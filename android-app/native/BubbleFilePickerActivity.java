package live.markchat.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import java.util.ArrayList;
import java.util.List;

/** Transparent trampoline activity that opens Android's gallery/file picker for the overlay WebView. */
public class BubbleFilePickerActivity extends Activity {
    private static final int REQ_PICK = 4103;
    private boolean delivered = false;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        String[] rawTypes = getIntent() != null ? getIntent().getStringArrayExtra("acceptTypes") : null;
        boolean allowMultiple = getIntent() != null && getIntent().getBooleanExtra("allowMultiple", false);

        List<String> mimeTypes = new ArrayList<>();
        if (rawTypes != null) {
            for (String t : rawTypes) {
                if (t != null) {
                    String trimmed = t.trim();
                    if (!trimmed.isEmpty()) mimeTypes.add(trimmed);
                }
            }
        }

        Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
        pick.addCategory(Intent.CATEGORY_OPENABLE);
        if (mimeTypes.isEmpty()) {
            pick.setType("image/*");
        } else if (mimeTypes.size() == 1) {
            pick.setType(mimeTypes.get(0));
        } else {
            pick.setType("*/*");
            pick.putExtra(Intent.EXTRA_MIME_TYPES, mimeTypes.toArray(new String[0]));
        }
        if (allowMultiple) {
            pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        }

        try {
            startActivityForResult(Intent.createChooser(pick, "Fotoğraf seç"), REQ_PICK);
        } catch (RuntimeException e) {
            deliver(null);
            finish();
            overridePendingTransition(0, 0);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        Uri[] result = null;
        if (requestCode == REQ_PICK && resultCode == RESULT_OK && data != null) {
            ClipData clip = data.getClipData();
            if (clip != null && clip.getItemCount() > 0) {
                List<Uri> uris = new ArrayList<>();
                for (int i = 0; i < clip.getItemCount(); i++) {
                    Uri u = clip.getItemAt(i).getUri();
                    if (u != null) uris.add(u);
                }
                if (!uris.isEmpty()) result = uris.toArray(new Uri[0]);
            } else if (data.getData() != null) {
                result = new Uri[] { data.getData() };
            }
        }
        deliver(result);
        finish();
        overridePendingTransition(0, 0);
    }

    @Override
    protected void onDestroy() {
        if (!delivered) deliver(null);
        super.onDestroy();
    }

    private void deliver(Uri[] uris) {
        if (delivered) return;
        delivered = true;
        FloatingBubbleService.deliverFileChooserResult(uris);
    }
}
