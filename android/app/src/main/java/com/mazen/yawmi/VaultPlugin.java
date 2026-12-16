package com.mazen.yawmi;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * تشفير مفتاح المساعد بمفتاح جوه Android Keystore (المفتاح نفسه ما بيطلعش من التليفون).
 * seal: نص ← base64(iv 12 بايت + المشفّر). open: العكس. الـ JS بيحفظ الناتج في yawmi-ai-kenc.
 */
@CapacitorPlugin(name = "YawmiVault")
public class VaultPlugin extends Plugin {
    private static final String ALIAS = "yawmi-ai-key";

    private static SecretKey key() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(ALIAS)) return ((KeyStore.SecretKeyEntry) ks.getEntry(ALIAS, null)).getSecretKey();
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build());
        return g.generateKey();
    }

    @PluginMethod
    public void seal(PluginCall call) {
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, key());
            byte[] iv = c.getIV();
            byte[] ct = c.doFinal(call.getString("text", "").getBytes(StandardCharsets.UTF_8));
            byte[] all = new byte[iv.length + ct.length];
            System.arraycopy(iv, 0, all, 0, iv.length);
            System.arraycopy(ct, 0, all, iv.length, ct.length);
            JSObject r = new JSObject();
            r.put("data", Base64.encodeToString(all, Base64.NO_WRAP));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("SEAL_FAILED");
        }
    }

    @PluginMethod
    public void open(PluginCall call) {
        try {
            byte[] all = Base64.decode(call.getString("data", ""), Base64.NO_WRAP);
            if (all.length < 13) throw new IllegalArgumentException("short");
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, all, 0, 12));
            byte[] pt = c.doFinal(all, 12, all.length - 12);
            JSObject r = new JSObject();
            r.put("text", new String(pt, StandardCharsets.UTF_8));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("OPEN_FAILED");
        }
    }
}
