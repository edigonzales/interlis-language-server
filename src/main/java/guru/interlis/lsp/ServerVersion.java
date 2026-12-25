package guru.interlis.lsp;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** Build identity of this server, independent of the compiler SDK used by the host. */
final class ServerVersion {
    static final String NAME = "interlis-language-server";
    static final String VERSION = read();

    private ServerVersion() {}

    private static String read() {
        try (var input = ServerVersion.class.getResourceAsStream("version.txt")) {
            if (input == null) throw new IllegalStateException("Missing server version resource");
            return new String(input.readAllBytes(), StandardCharsets.UTF_8).strip();
        } catch (IOException error) {
            throw new ExceptionInInitializerError(error);
        }
    }
}
