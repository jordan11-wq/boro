package ci.boro.livreur;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FullScreenOfferPlugin.class);
        super.onCreate(savedInstanceState);
        enableLockscreenDisplay();
        forwardOfferIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        forwardOfferIntent(intent);
    }

    private void enableLockscreenDisplay() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                    | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
            );
        }
    }

    private void forwardOfferIntent(Intent intent) {
        if (intent == null || getBridge() == null) {
            return;
        }
        String offerId = intent.getStringExtra("boroOfferId");
        if (offerId != null && !offerId.isEmpty()) {
            String safeId = offerId.replaceAll("[^a-zA-Z0-9_-]", "");
            getBridge().triggerWindowJSEvent(
                "boroIncomingOffer",
                "{\"offerId\":\"" + safeId + "\"}"
            );
        }
    }
}
