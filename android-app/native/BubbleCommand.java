package live.markchat.app;

import java.net.URI;

/** Pure navigation allow-list, also tested without Android. */
public final class BubbleCommand {
    private BubbleCommand() {}

    public static String action(String origin, String current, String target,
            boolean mainFrame, boolean gesture, boolean redirect) {
        if (!mainFrame || !gesture || redirect || current == null || target == null) return null;
        try {
            URI trusted = new URI(origin);
            URI source = new URI(current);
            URI destination = new URI(target);
            if (!sameOrigin(trusted, source) || !sameOrigin(trusted, destination)
                    || !"/yuzen-baloncuk".equals(source.getRawPath())
                        for (String action : new String[] {"aktiflestir", "kapat", "izin", "kullanim-izin"}) {
                    || destination.getRawFragment() != null) return null;
            String query = destination.getRawQuery();
            if ("islem=aktiflestir".equals(query)) return "aktiflestir";
            if ("islem=kapat".equals(query)) return "kapat";
            if ("islem=izin".equals(query)) return "izin";
                        if ("islem=kullanim-izin".equals(query)) return "kullanim-izin";
        } catch (Exception ignored) {
            // Malformed or non-HTTPS URLs can never invoke a native action.
        }
        return null;
    }

    private static boolean sameOrigin(URI trusted, URI value) {
        return "https".equalsIgnoreCase(trusted.getScheme())
            && "https".equalsIgnoreCase(value.getScheme())
            && trusted.getHost() != null && trusted.getHost().equalsIgnoreCase(value.getHost())
            && value.getRawUserInfo() == null
            && port(trusted) == port(value);
    }

    private static int port(URI value) { return value.getPort() == -1 ? 443 : value.getPort(); }
}
