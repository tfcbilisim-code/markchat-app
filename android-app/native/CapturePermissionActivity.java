package live.markchat.app;

import android.app.Activity;
import android.content.Intent;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Bundle;

/** Transparent trampoline activity that asks Android for screen capture permission. */
public class CapturePermissionActivity extends Activity {
    private static final int REQ_CAPTURE = 4102;
    private String mode = "screenshot";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (getIntent() != null && getIntent().hasExtra("mode")) {
            mode = getIntent().getStringExtra("mode");
        }
        MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
        if (mpm == null) {
            finish();
            return;
        }
        try {
            startActivityForResult(mpm.createScreenCaptureIntent(), REQ_CAPTURE);
        } catch (RuntimeException e) {
            finish();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_CAPTURE && resultCode == RESULT_OK && data != null) {
            Intent svc = new Intent(this, FloatingBubbleService.class);
            svc.setAction("capture_granted");
            svc.putExtra("mode", mode);
            svc.putExtra("resultCode", resultCode);
            svc.putExtra("data", data);
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(svc);
            else startService(svc);
        }
        finish();
        overridePendingTransition(0, 0);
    }
}
