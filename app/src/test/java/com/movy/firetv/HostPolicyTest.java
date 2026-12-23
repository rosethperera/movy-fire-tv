package com.movy.firetv;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

import java.util.Set;

public class HostPolicyTest {
    @Test
    public void allowsOnlySecureMovyPages() {
        assertTrue(HostPolicy.isAllowedMainFrame("https", "movy.sx", "https://movy.sx/"));
        assertTrue(HostPolicy.isAllowedMainFrame("https", "www.movy.sx", "https://www.movy.sx/"));
        assertTrue(HostPolicy.isAllowedMainFrame("about", null, "about:blank"));

        assertFalse(HostPolicy.isAllowedMainFrame("http", "movy.sx", "http://movy.sx/"));
        assertFalse(HostPolicy.isAllowedMainFrame("https", "movy.sx.example", "https://movy.sx.example/"));
        assertFalse(HostPolicy.isAllowedMainFrame("https", "evil-movy.sx", "https://evil-movy.sx/"));
        assertFalse(HostPolicy.isAllowedMainFrame("data", null, "data:text/html,hello"));
    }

    @Test
    public void blocksExactHostsAndSubdomains() {
        Set<String> blockList = Set.of("tracker.example", "ads.example");

        assertTrue(HostPolicy.isBlocked("tracker.example", blockList));
        assertTrue(HostPolicy.isBlocked("img.tracker.example", blockList));
        assertFalse(HostPolicy.isBlocked("tracker.example.safe", blockList));
        assertFalse(HostPolicy.isBlocked(null, blockList));
    }
}
