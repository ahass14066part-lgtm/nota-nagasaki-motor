package com.nagasakimotor.nota;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

public class ReceiptFileProvider extends ContentProvider {

    @Override
    public boolean onCreate() {
        return true;
    }

    private File resolveTargetFile(Uri uri) {
        if (getContext() == null || uri == null) return null;
        String last = uri.getLastPathSegment();
        if (last == null || last.trim().isEmpty()) return null;
        String safeName = last.replaceAll("[^a-zA-Z0-9._-]", "_");
        File dir = new File(getContext().getCacheDir(), "shared_receipts");
        return new File(dir, safeName);
    }

    @Override
    public String getType(Uri uri) {
        String s = uri != null ? uri.toString().toLowerCase() : "";
        if (s.endsWith(".png")) return "image/png";
        return "image/jpeg";
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File file = resolveTargetFile(uri);
        if (file == null || !file.exists()) {
            throw new FileNotFoundException("Receipt file not found");
        }
        return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        File file = resolveTargetFile(uri);
        String[] cols = (projection != null && projection.length > 0)
                ? projection
                : new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor cursor = new MatrixCursor(cols, 1);
        Object[] row = new Object[cols.length];
        for (int i = 0; i < cols.length; i++) {
            if (OpenableColumns.DISPLAY_NAME.equals(cols[i])) {
                row[i] = file != null ? file.getName() : "nota.jpg";
            } else if (OpenableColumns.SIZE.equals(cols[i])) {
                row[i] = (file != null && file.exists()) ? file.length() : 0L;
            } else {
                row[i] = null;
            }
        }
        cursor.addRow(row);
        return cursor;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }
}
