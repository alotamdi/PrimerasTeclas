package app.primerasteclas;

/**
 * Trocea un flujo MIDI en mensajes de canal completos. Admite varios mensajes por
 * paquete, "running status" y bytes de tiempo real intercalados. Sin dependencias de
 * Android para poder probarlo en el ordenador.
 */
public final class MidiParser {
    public interface Sink { void message(int status, int data1, int data2); }

    private final Sink sink;
    private int status;      // último byte de estado de canal; 0 si no hay
    private int needed;      // bytes de datos que pide ese estado
    private int have;
    private int first;

    public MidiParser(Sink sink) { this.sink = sink; }

    public void feed(byte[] data, int offset, int count) {
        for (int i = offset; i < offset + count; i++) {
            int b = data[i] & 0xFF;
            if (b >= 0xF8) continue;                    // tiempo real: no interrumpe nada
            if (b >= 0xF0) { status = 0; have = 0; continue; }   // sistema: cancela el running status
            if (b >= 0x80) {
                status = b; have = 0;
                int kind = b & 0xF0;
                needed = (kind == 0xC0 || kind == 0xD0) ? 1 : 2;
                continue;
            }
            if (status == 0) continue;                  // dato suelto (p. ej. dentro de un sysex)
            if (have == 0 && needed == 2) { first = b; have = 1; continue; }
            if (needed == 1) sink.message(status, b, 0); else sink.message(status, first, b);
            have = 0;                                   // el estado se mantiene: running status
        }
    }
}
