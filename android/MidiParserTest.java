import app.primerasteclas.MidiParser;
import java.util.ArrayList;
import java.util.List;

/** Prueba del analizador MIDI en el ordenador: java -cp build/test MidiParserTest */
public class MidiParserTest {
    public static void main(String[] args) {
        List<String> got = new ArrayList<>();
        MidiParser p = new MidiParser((s, a, b) -> got.add(s + ":" + a + ":" + b));
        byte[] data = {
            (byte) 0x90, 60, 100,            // nota
            64, 90,                          // running status
            (byte) 0xF8,                     // reloj intercalado
            (byte) 0x80, 60, 0,              // nota fuera
            (byte) 0x90, 67, (byte) 0xFE, 80, // tiempo real en mitad de un mensaje
            (byte) 0xC0, 5,                  // cambio de programa (1 dato)
            (byte) 0xF0, 1, 2, 3, (byte) 0xF7, // sysex: se ignora
            10, 20,                          // datos sueltos tras sysex: se ignoran
            (byte) 0x91, 72,                 // mensaje partido entre dos paquetes...
        };
        p.feed(data, 0, data.length);
        p.feed(new byte[] { 55 }, 0, 1);     // ...que termina aquí
        String expected = "[144:60:100, 144:64:90, 128:60:0, 144:67:80, 192:5:0, 145:72:55]";
        if (!got.toString().equals(expected)) {
            System.out.println("FALLO\n esperado " + expected + "\n obtenido " + got);
            System.exit(1);
        }
        System.out.println("MidiParser OK: " + got.size() + " mensajes");
    }
}
