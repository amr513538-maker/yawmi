package com.mazen.yawmi;

import android.os.CancellationSignal;
import android.util.Base64;
import androidx.core.content.ContextCompat;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import org.json.JSONObject;

/**
 * الدخول بحساب جوجل (Credential Manager). مفيش سيرفر: التطبيق بياخد الاسم والإيميل والصورة ورقم الحساب (sub) بس.
 * رقم «Web client ID» بيتحط في res/values/strings.xml (google_web_client_id). لو فاضي، الدخول بجوجل مقفول والتطبيق بيشتغل زي الأول.
 */
@CapacitorPlugin(name = "GoogleAuth")
public class GoogleAuthPlugin extends Plugin {

    private String clientId() {
        int id = getContext().getResources().getIdentifier("google_web_client_id", "string", getContext().getPackageName());
        return id == 0 ? "" : getContext().getString(id).trim();
    }

    @PluginMethod
    public void config(PluginCall call) {
        JSObject o = new JSObject();
        o.put("configured", !clientId().isEmpty());
        call.resolve(o);
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        String cid = clientId();
        if (cid.isEmpty()) { call.reject("الدخول بجوجل مش متظبط في النسخة دي", "NOT_CONFIGURED"); return; }
        if (getActivity() == null) { call.reject("التطبيق مش ظاهر", "FAILED"); return; }
        GetSignInWithGoogleOption opt = new GetSignInWithGoogleOption.Builder(cid).build();
        GetCredentialRequest req = new GetCredentialRequest.Builder().addCredentialOption(opt).build();
        CredentialManager cm = CredentialManager.create(getContext());
        cm.getCredentialAsync(getActivity(), req, new CancellationSignal(), ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse r) {
                    Credential c = r.getCredential();
                    if (!(c instanceof CustomCredential) || !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                        call.reject("رد غير متوقع من جوجل", "FAILED");
                        return;
                    }
                    try {
                        GoogleIdTokenCredential g = GoogleIdTokenCredential.createFrom(c.getData());
                        JSObject o = new JSObject();
                        o.put("email", g.getId());
                        o.put("name", g.getDisplayName() == null ? "" : g.getDisplayName());
                        o.put("first", g.getGivenName() == null ? "" : g.getGivenName());
                        o.put("pic", g.getProfilePictureUri() == null ? "" : g.getProfilePictureUri().toString());
                        o.put("sub", sub(g.getIdToken(), g.getId()));
                        call.resolve(o);
                    } catch (Exception e) {
                        call.reject("ما قدرتش أقرا بيانات الحساب", "FAILED");
                    }
                }

                @Override
                public void onError(GetCredentialException e) {
                    String m = String.valueOf(e.getMessage()) + " " + e.getType();
                    String code = e instanceof GetCredentialCancellationException ? "CANCELED"
                        : e instanceof NoCredentialException ? "NO_ACCOUNT"
                        : m.toLowerCase().contains("network") ? "NETWORK" : "FAILED";
                    call.reject(String.valueOf(e.getMessage()), code);
                }
            });
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        CredentialManager cm = CredentialManager.create(getContext());
        cm.clearCredentialStateAsync(new ClearCredentialStateRequest(), new CancellationSignal(), ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<Void, ClearCredentialException>() {
                @Override public void onResult(Void v) { call.resolve(); }
                @Override public void onError(ClearCredentialException e) { call.resolve(); }
            });
    }

    // رقم الحساب الثابت (sub) من التوكن؛ لو ما اتقريش نستخدم الإيميل
    private static String sub(String token, String fallback) {
        try {
            String[] p = token.split("\\.");
            String json = new String(Base64.decode(p[1], Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP), "UTF-8");
            String s = new JSONObject(json).optString("sub", "");
            return s.isEmpty() ? fallback : s;
        } catch (Exception e) {
            return fallback;
        }
    }
}
