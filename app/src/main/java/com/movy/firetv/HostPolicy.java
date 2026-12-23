package com.movy.firetv;

import java.util.Locale;
import java.util.Set;

final class HostPolicy {
    private static final String PRIMARY_HOST = "movy.sx";

    private HostPolicy() {
    }

    static boolean isAllowedMainFrame(String scheme, String host, String rawUri) {
        if ("about".equalsIgnoreCase(scheme)) {
            return "about:blank".equalsIgnoreCase(rawUri);
        }
        if (!"https".equalsIgnoreCase(scheme) || host == null) {
            return false;
        }
        String normalized = host.toLowerCase(Locale.US);
        return normalized.equals(PRIMARY_HOST) || normalized.endsWith("." + PRIMARY_HOST);
    }

    static boolean isBlocked(String host, Set<String> blockedHosts) {
        if (host == null) {
            return false;
        }
        String normalized = host.toLowerCase(Locale.US);
        for (String blocked : blockedHosts) {
            if (normalized.equals(blocked) || normalized.endsWith("." + blocked)) {
                return true;
            }
        }
        return false;
    }
}
