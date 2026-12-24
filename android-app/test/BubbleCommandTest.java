package live.markchat.app;

public final class BubbleCommandTest {
    private static final String ORIGIN = "https://mark-chat.live";
    private static final String PAGE = ORIGIN + "/yuzen-baloncuk";
    private static int checks;

    private static void check(String expected, String source, String target,
            boolean mainFrame, boolean gesture, boolean redirect) {
        String actual = BubbleCommand.action(ORIGIN, source, target, mainFrame, gesture, redirect);
        if (expected == null ? actual != null : !expected.equals(actual)) {
            throw new AssertionError("Unexpected native action: " + actual);
        }
        checks++;
    }

    public static void main(String[] args) {
        for (String action : new String[] {"aktiflestir", "kapat", "izin"}) {
            check(action, PAGE, PAGE + "?islem=" + action, true, true, false);
        }
        check(null, PAGE, PAGE + "?islem=aktiflestir", true, false, false);
        check(null, PAGE, PAGE + "?islem=aktiflestir", false, true, false);
        check(null, PAGE, PAGE + "?islem=aktiflestir", true, true, true);
        check(null, ORIGIN + "/akis", PAGE + "?islem=aktiflestir", true, true, false);
        check(null, "https://other.example/yuzen-baloncuk", PAGE + "?islem=aktiflestir", true, true, false);
        check(null, PAGE, "https://other.example/yuzen-baloncuk?islem=aktiflestir", true, true, false);
        check(null, PAGE, "http://mark-chat.live/yuzen-baloncuk?islem=aktiflestir", true, true, false);
        check(null, PAGE, PAGE + "?islem=unknown", true, true, false);
        check(null, PAGE, PAGE + "?islem=aktiflestir&extra=1", true, true, false);
        check(null, PAGE, PAGE + "?islem=aktiflestir#fragment", true, true, false);
        check(null, PAGE, "https://user@mark-chat.live/yuzen-baloncuk?islem=aktiflestir", true, true, false);
        check(null, PAGE, "https://mark-chat.live:444/yuzen-baloncuk?islem=aktiflestir", true, true, false);
        check(null, null, PAGE + "?islem=aktiflestir", true, true, false);
        check(null, PAGE, "invalid url", true, true, false);
        System.out.println(checks + " bubble command checks passed");
    }
}