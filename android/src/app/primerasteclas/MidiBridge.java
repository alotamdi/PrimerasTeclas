package app.primerasteclas;

import android.content.Context;
import android.media.midi.MidiDevice;
import android.media.midi.MidiDeviceInfo;
import android.media.midi.MidiManager;
import android.media.midi.MidiOutputPort;
import android.media.midi.MidiReceiver;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONArray;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Lee los pianos conectados con la API MIDI de Android y pasa las notas a la página.
 * Los dispositivos USB no necesitan ningún permiso.
 */
public final class MidiBridge {
    private final WebView web;
    private final MidiManager manager;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Map<Integer, Open> open = new LinkedHashMap<>();
    private boolean started;

    private static final class Open {
        String name;
        MidiDevice device;
        final List<MidiOutputPort> ports = new ArrayList<>();
    }

    MidiBridge(Context context, WebView web) {
        this.web = web;
        this.manager = context.getPackageManager().hasSystemFeature("android.software.midi")
                ? (MidiManager) context.getSystemService(Context.MIDI_SERVICE) : null;
    }

    /** La página lo llama cuando ya tiene sus funciones listas. */
    @JavascriptInterface
    public void ready() {
        main.post(() -> {
            if (manager != null && !started) {
                started = true;
                manager.registerDeviceCallback(callback, main);
                for (MidiDeviceInfo info : manager.getDevices()) attach(info);
            }
            report();
        });
    }

    @JavascriptInterface
    public boolean supported() { return manager != null; }

    private final MidiManager.DeviceCallback callback = new MidiManager.DeviceCallback() {
        @Override public void onDeviceAdded(MidiDeviceInfo info) { attach(info); }
        @Override public void onDeviceRemoved(MidiDeviceInfo info) { detach(info.getId()); report(); }
    };

    private void attach(final MidiDeviceInfo info) {
        // Para Android, un puerto "de salida" es por donde el dispositivo nos envía datos.
        if (info.getOutputPortCount() == 0 || open.containsKey(info.getId())) return;
        manager.openDevice(info, device -> {
            if (device == null) return;
            Open entry = new Open();
            entry.device = device;
            entry.name = nameOf(info);
            for (int i = 0; i < info.getOutputPortCount(); i++) {
                MidiOutputPort port = device.openOutputPort(i);
                if (port == null) continue;
                port.connect(new Receiver());
                entry.ports.add(port);
            }
            open.put(info.getId(), entry);
            report();
        }, main);
    }

    private void detach(int id) {
        Open entry = open.remove(id);
        if (entry == null) return;
        for (MidiOutputPort port : entry.ports) try { port.close(); } catch (IOException ignored) { }
        try { entry.device.close(); } catch (IOException ignored) { }
    }

    private static String nameOf(MidiDeviceInfo info) {
        Bundle p = info.getProperties();
        String name = p.getString(MidiDeviceInfo.PROPERTY_NAME);
        if (name == null || name.isEmpty()) name = p.getString(MidiDeviceInfo.PROPERTY_PRODUCT);
        return name == null || name.isEmpty() ? "Piano MIDI" : name;
    }

    private void report() {
        JSONArray names = new JSONArray();
        for (Open entry : open.values()) names.put(entry.name);
        js("window.__nativeMidiDevices&&window.__nativeMidiDevices(" + names + ")");
    }

    private void js(final String code) {
        main.post(() -> web.evaluateJavascript(code, null));
    }

    void close() {
        if (manager != null && started) manager.unregisterDeviceCallback(callback);
        for (Integer id : new ArrayList<>(open.keySet())) detach(id);
    }

    /** Un analizador por puerto: cada uno lleva su propio "running status". */
    private final class Receiver extends MidiReceiver {
        private final MidiParser parser = new MidiParser((status, d1, d2) ->
                js("window.__nativeMidi&&window.__nativeMidi(" + status + "," + d1 + "," + d2 + ")"));

        @Override
        public void onSend(byte[] msg, int offset, int count, long timestamp) {
            parser.feed(msg, offset, count);
        }
    }
}
