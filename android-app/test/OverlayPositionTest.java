package live.markchat.app;

public class OverlayPositionTest {
    private static void check(int actual, int expected) {
        if (actual != expected) throw new AssertionError(actual + " != " + expected);
    }
    public static void main(String[] args) {
        // Dragging cannot leave the phone display, including after rotation.
        check(OverlayPosition.clamp(-40,1080,56),0);
        check(OverlayPosition.clamp(2000,1080,56),1024);
        check(OverlayPosition.clamp(200,1080,56),200);
        check(OverlayPosition.clamp(100,40,56),0);
        // Released bubbles dock to the nearer edge rather than covering a game centre.
        check(OverlayPosition.edge(200,1080,56),0);
        check(OverlayPosition.edge(900,1080,56),1024);
        check(OverlayPosition.edge(200,40,56),0);
        System.out.println("7 overlay geometry checks passed");
    }
}