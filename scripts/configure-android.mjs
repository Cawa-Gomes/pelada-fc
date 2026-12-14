import fs from 'node:fs';
import path from 'node:path';

const androidRoot = path.resolve(process.cwd(), 'android');
if (!fs.existsSync(androidRoot)) {
  console.error('Diretório android/ não encontrado. Execute "npx cap add android" primeiro.');
  process.exit(1);
}

const MAIN_ACTIVITY_JAVA = `package com.peladafc.app;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int APP_DARK_BG = Color.parseColor("#0a0f0a");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        configureSystemBarsAndInsets();
        enableHighRefreshRate();
        configureWebView();
        configureBackNavigation();
    }

    @SuppressWarnings("deprecation")
    private void configureSystemBarsAndInsets() {
        Window window = getWindow();
        window.getDecorView().setBackgroundColor(APP_DARK_BG);
        WindowCompat.setDecorFitsSystemWindows(window, false);

        if (Build.VERSION.SDK_INT < 35) {
            window.setStatusBarColor(APP_DARK_BG);
            window.setNavigationBarColor(APP_DARK_BG);
        }

        // Keep status bar and navigation bar icons crisp white on dark #0a0f0a background
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        }

        // Pad native root container with status bar, camera cutout, nav bar, and IME insets
        // so system bars NEVER overlap the top header or bottom navigation on Android 10-16
        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setBackgroundColor(APP_DARK_BG);
            ViewCompat.setOnApplyWindowInsetsListener(contentView, (view, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                int bottomInset = Math.max(bars.bottom, ime.bottom);
                view.setPadding(bars.left, bars.top, bars.right, bottomInset);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(contentView);
        }
    }

    @SuppressWarnings("deprecation")
    private void enableHighRefreshRate() {
        // Request the highest refresh rate mode (90Hz / 120Hz / 144Hz) matching current resolution
        try {
            Window window = getWindow();
            Display display = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                display = getDisplay();
            }
            if (display == null) {
                WindowManager wm = getWindowManager();
                if (wm != null) {
                    display = wm.getDefaultDisplay();
                }
            }
            if (display == null) return;

            Display.Mode currentMode = display.getMode();
            Display.Mode[] supportedModes = display.getSupportedModes();
            if (currentMode == null || supportedModes == null) return;

            Display.Mode bestMode = currentMode;
            for (Display.Mode mode : supportedModes) {
                if (mode.getPhysicalWidth() == currentMode.getPhysicalWidth()
                        && mode.getPhysicalHeight() == currentMode.getPhysicalHeight()
                        && mode.getRefreshRate() > bestMode.getRefreshRate()) {
                    bestMode = mode;
                }
            }

            if (bestMode.getModeId() != currentMode.getModeId()) {
                WindowManager.LayoutParams params = window.getAttributes();
                params.preferredDisplayModeId = bestMode.getModeId();
                window.setAttributes(params);
            }
        } catch (Throwable ignored) {
            // Fall back safely to system default refresh rate
        }
    }

    private void configureWebView() {
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                WebView webView = getBridge().getWebView();
                webView.setBackgroundColor(APP_DARK_BG);
                webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
            }
        } catch (Throwable ignored) {
            // Keep default WebView configuration
        }
    }

    private void configureBackNavigation() {
        // Intercept both Android hardware back button and back swipe gesture
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = (getBridge() != null) ? getBridge().getWebView() : null;
                if (webView == null) {
                    moveTaskToBack(true);
                    return;
                }
                webView.evaluateJavascript(
                    "(function(){ try { return window.__peladaHandleBack ? window.__peladaHandleBack() : 'fallback'; } catch(e) { return 'fallback'; } })()",
                    result -> {
                        if ("\\"minimize\\"".equals(result)) {
                            moveTaskToBack(true);
                        } else if ("\\"fallback\\"".equals(result)) {
                            if (webView.canGoBack()) {
                                webView.goBack();
                            } else {
                                moveTaskToBack(true);
                            }
                        }
                    }
                );
            }
        });
    }
}
`;

// 1. Write patched MainActivity.java
const mainActivityPath = path.join(
  androidRoot,
  'app',
  'src',
  'main',
  'java',
  'com',
  'peladafc',
  'app',
  'MainActivity.java'
);
fs.mkdirSync(path.dirname(mainActivityPath), { recursive: true });
fs.writeFileSync(mainActivityPath, MAIN_ACTIVITY_JAVA, 'utf8');
console.log('Patched MainActivity.java');

// 2. Patch styles.xml so cold start has dark #0a0f0a background & bars
const stylesPath = path.join(androidRoot, 'app', 'src', 'main', 'res', 'values', 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('android:windowBackground')) {
    const darkItems = [
      '        <item name="android:statusBarColor">#0a0f0a</item>',
      '        <item name="android:navigationBarColor">#0a0f0a</item>',
      '        <item name="android:windowBackground">#0a0f0a</item>',
      '        <item name="android:windowLightStatusBar">false</item>',
    ].join('\n');
    styles = styles.replace(/<\/style>/g, `${darkItems}\n    </style>`);
    fs.writeFileSync(stylesPath, styles, 'utf8');
    console.log('Patched styles.xml');
  }
}

// 3. Patch AndroidManifest.xml for hardware acceleration, clean keyboard resize, and WebView back gesture handling
const manifestPath = path.join(androidRoot, 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('android:hardwareAccelerated')) {
    manifest = manifest.replace(
      '<application',
      '<application\n        android:hardwareAccelerated="true"'
    );
  }
  if (!manifest.includes('android:enableOnBackInvokedCallback')) {
    manifest = manifest.replace(
      '<application',
      '<application\n        android:enableOnBackInvokedCallback="false"'
    );
  }
  if (!manifest.includes('android:windowSoftInputMode')) {
    manifest = manifest.replace(
      '<activity',
      '<activity\n            android:windowSoftInputMode="adjustResize"'
    );
  }
  if (!manifest.includes('android:scheme="com.peladafc.app"')) {
    const deepLinkFilter = [
      '            <intent-filter>',
      '                <action android:name="android.intent.action.VIEW" />',
      '                <category android:name="android.intent.category.DEFAULT" />',
      '                <category android:name="android.intent.category.BROWSABLE" />',
      '                <data android:scheme="com.peladafc.app" />',
      '            </intent-filter>',
      '        </activity>',
    ].join('\n');
    manifest = manifest.replace('</activity>', deepLinkFilter);
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Patched AndroidManifest.xml');
}

console.log('ANDROID_NATIVE_CONFIG_DONE');
