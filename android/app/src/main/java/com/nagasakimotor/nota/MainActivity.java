package com.nagasakimotor.nota;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public class MainActivity extends Activity {

    private static final String APP_URL = "https://nota-nagasaki-motor.vercel.app";
    private static final UUID SPP_UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private static final int REQ_BT_PERMS = 1001;
    private static final int REQ_FILE_CHOOSER = 1002;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;

    private BluetoothAdapter btAdapter;
    private BluetoothSocket btSocket;
    private OutputStream btOut;
    private String connectedName = "";
    private String connectedAddress = "";

    private final Map<String, BluetoothDevice> discoveredDevices = new LinkedHashMap<>();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private boolean receiverRegistered = false;

    private final BroadcastReceiver btReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String action = intent.getAction();
            if (BluetoothDevice.ACTION_FOUND.equals(action)) {
                BluetoothDevice device = intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
                if (device != null && device.getAddress() != null) {
                    discoveredDevices.put(device.getAddress(), device);
                    notifyJs("window.dispatchEvent(new CustomEvent('android-bt-updated'))");
                }
            } else if (BluetoothAdapter.ACTION_STATE_CHANGED.equals(action)) {
                notifyJs("window.dispatchEvent(new CustomEvent('android-bt-updated'))");
            }
        }
    };

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        btAdapter = BluetoothAdapter.getDefaultAdapter();
        registerBtReceiver();

        webView = new WebView(this);
        setContentView(webView);

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setAllowFileAccess(true);
        ws.setLoadWithOverviewMode(true);
        ws.setUseWideViewPort(true);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);

        webView.addJavascriptInterface(new AndroidPrinterBridge(), "AndroidPrinter");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String url = uri.toString();
                if (url.startsWith("https://nota-nagasaki-motor.vercel.app")
                        || url.startsWith("http://localhost")
                        || url.startsWith("http://192.168.")) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) {
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> filePathCb,
                    FileChooserParams fileChooserParams) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = filePathCb;
                try {
                    Intent intent = fileChooserParams.createIntent();
                    startActivityForResult(intent, REQ_FILE_CHOOSER);
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }
        });

        webView.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {
            if (url != null && url.startsWith("data:")) {
                saveDataUriToDownloads(url, mimetype);
            } else if (url != null) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {
                }
            }
        });

        webView.loadUrl(APP_URL);
    }

    private void registerBtReceiver() {
        if (receiverRegistered) return;
        IntentFilter filter = new IntentFilter();
        filter.addAction(BluetoothDevice.ACTION_FOUND);
        filter.addAction(BluetoothAdapter.ACTION_STATE_CHANGED);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(btReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(btReceiver, filter);
        }
        receiverRegistered = true;
    }

    private void notifyJs(String script) {
        mainHandler.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(script, null);
            }
        });
    }

    private boolean hasBtPermissions() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED
                    && checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) == PackageManager.PERMISSION_GRANTED;
        }
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void requestBtPermissionsInternal() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            requestPermissions(
                    new String[]{
                            Manifest.permission.BLUETOOTH_CONNECT,
                            Manifest.permission.BLUETOOTH_SCAN
                    },
                    REQ_BT_PERMS);
        } else {
            requestPermissions(
                    new String[]{Manifest.permission.ACCESS_FINE_LOCATION},
                    REQ_BT_PERMS);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_BT_PERMS) {
            notifyJs("window.dispatchEvent(new CustomEvent('android-bt-updated'))");
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                results = new Uri[]{data.getData()};
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (receiverRegistered) {
            try {
                unregisterReceiver(btReceiver);
            } catch (Exception ignored) {
            }
            receiverRegistered = false;
        }
        closeSocketInternal();
        super.onDestroy();
    }

    private void closeSocketInternal() {
        try {
            if (btOut != null) btOut.close();
        } catch (Exception ignored) {
        }
        try {
            if (btSocket != null) btSocket.close();
        } catch (Exception ignored) {
        }
        btOut = null;
        btSocket = null;
        connectedName = "";
        connectedAddress = "";
    }

    private void saveDataUriToDownloads(String dataUri, String mimeType) {
        try {
            int comma = dataUri.indexOf(',');
            if (comma < 0) return;
            String header = dataUri.substring(0, comma);
            String payload = dataUri.substring(comma + 1);
            byte[] bytes = header.contains(";base64")
                    ? Base64.decode(payload, Base64.DEFAULT)
                    : Uri.decode(payload).getBytes("UTF-8");

            String ext = "bin";
            if (header.contains("image/jpeg") || header.contains("image/jpg")) ext = "jpg";
            else if (header.contains("image/png")) ext = "png";
            else if (header.contains("text/csv")) ext = "csv";
            else if (header.contains("application/json")) ext = "json";

            String fileName = "Nota-Nagasaki-" + System.currentTimeMillis() + "." + ext;
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.Downloads.DISPLAY_NAME, fileName);
            cv.put(MediaStore.Downloads.MIME_TYPE, mimeType != null ? mimeType : "application/octet-stream");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri != null) {
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                        if (os != null) os.write(bytes);
                    }
                    Toast.makeText(this, "Disimpan ke Downloads: " + fileName, Toast.LENGTH_LONG).show();
                }
            }
        } catch (Exception e) {
            Toast.makeText(this, "Gagal menyimpan file: " + e.getMessage(), Toast.LENGTH_SHORT).show();
        }
    }

    private boolean isPackageInstalled(String pkg) {
        try {
            getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public class AndroidPrinterBridge {

        @JavascriptInterface
        public String getStatus() {
            JSONObject obj = new JSONObject();
            try {
                boolean supported = btAdapter != null;
                boolean hasPerm = hasBtPermissions();
                boolean enabled = supported && btAdapter.isEnabled();
                boolean connected = btSocket != null && btSocket.isConnected() && btOut != null;
                obj.put("supported", supported);
                obj.put("hasPermission", hasPerm);
                obj.put("enabled", enabled);
                obj.put("connected", connected);
                obj.put("name", connected ? connectedName : "");
                obj.put("address", connected ? connectedAddress : "");
            } catch (Exception ignored) {
            }
            return obj.toString();
        }

        @JavascriptInterface
        public void requestPermissions() {
            mainHandler.post(() -> requestBtPermissionsInternal());
        }

        @JavascriptInterface
        public void openBluetoothSettings() {
            mainHandler.post(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_BLUETOOTH_SETTINGS));
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void startScan() {
            if (btAdapter == null || !hasBtPermissions() || !btAdapter.isEnabled()) return;
            try {
                if (btAdapter.isDiscovering()) {
                    btAdapter.cancelDiscovery();
                }
                btAdapter.startDiscovery();
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public String listDevices() {
            JSONArray arr = new JSONArray();
            if (btAdapter == null || !hasBtPermissions()) return arr.toString();
            try {
                Map<String, BluetoothDevice> merged = new LinkedHashMap<>();
                Set<BluetoothDevice> bonded = btAdapter.getBondedDevices();
                if (bonded != null) {
                    for (BluetoothDevice d : bonded) {
                        if (d.getAddress() != null) merged.put(d.getAddress(), d);
                    }
                }
                for (Map.Entry<String, BluetoothDevice> e : discoveredDevices.entrySet()) {
                    if (!merged.containsKey(e.getKey())) {
                        merged.put(e.getKey(), e.getValue());
                    }
                }
                for (BluetoothDevice d : merged.values()) {
                    JSONObject item = new JSONObject();
                    String name = d.getName();
                    item.put("name", (name != null && !name.trim().isEmpty()) ? name : "Perangkat Bluetooth");
                    item.put("address", d.getAddress());
                    item.put("bonded", d.getBondState() == BluetoothDevice.BOND_BONDED);
                    arr.put(item);
                }
            } catch (Exception ignored) {
            }
            return arr.toString();
        }

        @JavascriptInterface
        public String connect(String address) {
            JSONObject res = new JSONObject();
            try {
                if (btAdapter == null) throw new Exception("Bluetooth tidak tersedia di HP ini.");
                if (!hasBtPermissions()) throw new Exception("Izin Bluetooth belum diberikan.");
                if (!btAdapter.isEnabled()) throw new Exception("Bluetooth HP masih mati.");

                try {
                    if (btAdapter.isDiscovering()) btAdapter.cancelDiscovery();
                } catch (Exception ignored) {
                }

                closeSocketInternal();

                BluetoothDevice device = btAdapter.getRemoteDevice(address);
                BluetoothSocket socket = null;
                try {
                    socket = device.createRfcommSocketToServiceRecord(SPP_UUID);
                    socket.connect();
                } catch (Exception primaryErr) {
                    try {
                        if (socket != null) socket.close();
                    } catch (Exception ignored) {
                    }
                    // Fallback RFCOMM channel 1 for V-TEC / Chinese SPP thermal printers
                    Method m = device.getClass().getMethod("createRfcommSocket", int.class);
                    socket = (BluetoothSocket) m.invoke(device, 1);
                    socket.connect();
                }

                btSocket = socket;
                btOut = socket.getOutputStream();
                String dName = device.getName();
                connectedName = (dName != null && !dName.trim().isEmpty()) ? dName : address;
                connectedAddress = address;

                res.put("ok", true);
                res.put("name", connectedName);
                res.put("address", connectedAddress);
            } catch (SecurityException se) {
                closeSocketInternal();
                try {
                    res.put("ok", false);
                    res.put("error", "Izin Bluetooth ditolak: " + se.getMessage());
                } catch (Exception ignored) {
                }
            } catch (Exception e) {
                closeSocketInternal();
                try {
                    res.put("ok", false);
                    res.put("error", "Gagal terhubung ke printer: " + e.getMessage());
                } catch (Exception ignored) {
                }
            }
            return res.toString();
        }

        @JavascriptInterface
        public void disconnect() {
            closeSocketInternal();
        }

        @JavascriptInterface
        public String printBase64(String base64Data) {
            JSONObject res = new JSONObject();
            try {
                if (btSocket == null || !btSocket.isConnected() || btOut == null) {
                    throw new Exception("Printer belum terhubung. Silakan hubungkan printer terlebih dahulu.");
                }
                byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                int offset = 0;
                int chunk = 512;
                while (offset < bytes.length) {
                    int len = Math.min(chunk, bytes.length - offset);
                    btOut.write(bytes, offset, len);
                    btOut.flush();
                    offset += len;
                    Thread.sleep(25);
                }
                res.put("ok", true);
            } catch (Exception e) {
                try {
                    res.put("ok", false);
                    res.put("error", e.getMessage());
                } catch (Exception ignored) {
                }
            }
            return res.toString();
        }

        @JavascriptInterface
        public void printWebPage(String jobName) {
            mainHandler.post(() -> {
                try {
                    PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    if (pm != null && webView != null) {
                        PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(jobName != null ? jobName : "Nota Nagasaki Motor");
                        pm.print(jobName != null ? jobName : "Nota Nagasaki Motor", adapter, new PrintAttributes.Builder().build());
                    }
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Gagal cetak sistem: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public String shareImageToWhatsApp(String base64Jpg, String fileName, String captionText) {
            JSONObject res = new JSONObject();
            try {
                if (base64Jpg == null || base64Jpg.trim().isEmpty()) {
                    throw new Exception("Data gambar nota kosong.");
                }
                String payload = base64Jpg;
                int comma = payload.indexOf(',');
                if (comma >= 0) {
                    payload = payload.substring(comma + 1);
                }
                byte[] imgBytes = Base64.decode(payload, Base64.DEFAULT);

                File dir = new File(getCacheDir(), "shared_receipts");
                if (!dir.exists()) {
                    dir.mkdirs();
                }
                File[] oldFiles = dir.listFiles();
                if (oldFiles != null) {
                    for (File f : oldFiles) {
                        try {
                            f.delete();
                        } catch (Exception ignored) {
                        }
                    }
                }

                String safeName = (fileName != null && !fileName.trim().isEmpty())
                        ? fileName.replaceAll("[^a-zA-Z0-9._-]", "_")
                        : ("Nota-" + System.currentTimeMillis() + ".jpg");
                if (!safeName.toLowerCase().endsWith(".jpg") && !safeName.toLowerCase().endsWith(".jpeg")) {
                    safeName += ".jpg";
                }

                File outFile = new File(dir, safeName);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(imgBytes);
                    fos.flush();
                }

                Uri contentUri = Uri.parse("content://" + getPackageName() + ".fileprovider/" + Uri.encode(safeName));
                boolean hasWa = isPackageInstalled("com.whatsapp");
                boolean hasWaBiz = isPackageInstalled("com.whatsapp.w4b");

                mainHandler.post(() -> {
                    Intent sendIntent = new Intent(Intent.ACTION_SEND);
                    sendIntent.setType("image/jpeg");
                    sendIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                    if (captionText != null && !captionText.trim().isEmpty()) {
                        sendIntent.putExtra(Intent.EXTRA_TEXT, captionText);
                    }
                    sendIntent.setClipData(ClipData.newRawUri("Nota JPG", contentUri));
                    sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                    try {
                        if (hasWa && !hasWaBiz) {
                            sendIntent.setPackage("com.whatsapp");
                            startActivity(sendIntent);
                        } else if (!hasWa && hasWaBiz) {
                            sendIntent.setPackage("com.whatsapp.w4b");
                            startActivity(sendIntent);
                        } else {
                            startActivity(Intent.createChooser(sendIntent, "Kirim Nota JPG ke WhatsApp"));
                        }
                    } catch (Exception ex) {
                        try {
                            sendIntent.setPackage(null);
                            startActivity(Intent.createChooser(sendIntent, "Kirim Nota JPG"));
                        } catch (Exception ex2) {
                            Toast.makeText(MainActivity.this, "Tidak ada aplikasi untuk berbagi gambar", Toast.LENGTH_SHORT).show();
                        }
                    }
                });

                res.put("ok", true);
            } catch (Exception e) {
                try {
                    res.put("ok", false);
                    res.put("error", e.getMessage());
                } catch (Exception ignored) {
                }
            }
            return res.toString();
        }
    }
}
