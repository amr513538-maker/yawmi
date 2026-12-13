package com.mazen.yawmi;

import com.google.ai.edge.litertlm.Backend;
import com.google.ai.edge.litertlm.BenchmarkInfo;
import com.google.ai.edge.litertlm.Content;
import com.google.ai.edge.litertlm.Contents;
import com.google.ai.edge.litertlm.Conversation;
import com.google.ai.edge.litertlm.ConversationConfig;
import com.google.ai.edge.litertlm.Engine;
import com.google.ai.edge.litertlm.EngineConfig;
import com.google.ai.edge.litertlm.Message;
import com.google.ai.edge.litertlm.MessageCallback;
import com.google.ai.edge.litertlm.SamplerConfig;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * الموديل اللي على التليفون (Gemma 4 عن طريق LiteRT-LM): تحميل في الذاكرة، ورد بيوصل حتة حتة، و«وقّف».
 * من غير أي حاجة من أندرويد عشان يتجرب على الكمبيوتر كمان. كل الشغل على خيط واحد بس (اللي بينادي).
 *
 * المحادثة بتتبني من أول وجديد لو التاريخ اتغير (عدّل / جرّب تاني / محادثة جديدة)،
 * ولو هو نفس اللي فات + رد الموديل + رسالة جديدة بتكمّل على نفس المحادثة من غير ما تعيد قراية الكلام كله.
 */
public final class LocalLlm {

    public interface Sink {
        /** الرد لحد دلوقتي (كله، مش الحتة الجديدة بس). */
        void text(String soFar);
    }

    public static final class Turn {
        public final boolean user;
        public final String text;

        public Turn(boolean user, String text) {
            this.user = user;
            this.text = text == null ? "" : text;
        }

        boolean same(Turn o) {
            // من غير المسافات والسطور اللي في الأول والآخر: التطبيق بيشيلها من الرد، والموديل لا
            return o != null && o.user == user && o.text.trim().equals(text.trim());
        }
    }

    public static final class Result {
        public String text = "";
        public boolean stopped;
        public double decodeTps, prefillTps, firstTokenSec;
        public int outTokens;
    }

    private Engine engine;
    private String path, backend = "";
    private double initSec;
    private Conversation conv;
    private String convSys;
    private final List<Turn> convHist = new ArrayList<>();
    private volatile Conversation running;
    private volatile boolean stopFlag;

    public synchronized boolean loaded(String p) {
        return engine != null && p != null && p.equals(path);
    }

    public String backend() {
        return backend;
    }

    public double initSec() {
        return initSec;
    }

    /** بيحمّل الموديل في الذاكرة: كارت الشاشة الأول، ولو ما نفعش المعالج. */
    public synchronized void load(String p, String cacheDir, int maxTokens, boolean tryGpu) throws Exception {
        if (loaded(p)) return;
        unload();
        long t0 = System.nanoTime();
        Exception gpuErr = null;
        if (tryGpu) {
            try {
                engine = open(p, new Backend.GPU(), cacheDir, maxTokens);
                backend = "gpu";
            } catch (Exception | UnsatisfiedLinkError e) {
                gpuErr = e instanceof Exception ? (Exception) e : new Exception(e);
                engine = null;
            }
        }
        if (engine == null) {
            try {
                engine = open(p, new Backend.CPU(), cacheDir, maxTokens);
                backend = "cpu";
            } catch (Exception e) {
                engine = null;
                if (gpuErr != null) e.addSuppressed(gpuErr);
                throw e;
            }
        }
        path = p;
        initSec = (System.nanoTime() - t0) / 1e9;
    }

    private static Engine open(String p, Backend b, String cacheDir, int maxTokens) throws Exception {
        EngineConfig cfg = new EngineConfig(p, b, null, null, maxTokens, null, cacheDir);
        Engine e = new Engine(cfg);
        try {
            e.initialize();
        } catch (Exception x) {
            try { e.close(); } catch (Exception ignore) { }
            throw x;
        }
        return e;
    }

    public synchronized void unload() {
        closeConv();
        if (engine != null) {
            try { engine.close(); } catch (Exception ignore) { }
        }
        engine = null;
        path = null;
        backend = "";
    }

    private void closeConv() {
        if (conv != null) {
            try { conv.close(); } catch (Exception ignore) { }
        }
        conv = null;
        convSys = null;
        convHist.clear();
    }

    /** وقّف الرد اللي شغال دلوقتي (من أي خيط). */
    public void stop() {
        stopFlag = true;
        Conversation c = running;
        if (c != null) {
            try { c.cancelProcess(); } catch (Exception ignore) { }
        }
    }

    /**
     * المحادثة جوه الموديل: لو نفس التعليمات ونفس اللي فات بتكمّل عليها، وإلا بتتبني من الأول.
     * بتتنادى قبل الرد، ومن warm أول ما الشات يتفتح.
     */
    public synchronized void prepare(String sys, List<Turn> hist) throws Exception {
        if (engine == null) throw new IllegalStateException("NO_MODEL");
        boolean reuse = conv != null && sys.equals(convSys) && hist.size() == convHist.size();
        for (int i = 0; reuse && i < hist.size(); i++) reuse = hist.get(i).same(convHist.get(i));
        if (reuse) return;
        closeConv();
        List<Message> init = new ArrayList<>();
        for (Turn t : hist) init.add(t.user ? Message.Companion.user(t.text) : Message.Companion.model(t.text));
        ConversationConfig cc = new ConversationConfig(Contents.Companion.of(sys), init,
                Collections.emptyList(), new SamplerConfig(64, 0.95, 1.0, 0));
        conv = engine.createConversation(cc);
        convSys = sys;
        convHist.addAll(hist);
    }

    /** نفس تنضيف reply، عشان warm يجهّز نفس المحادثة بالظبط. */
    public synchronized void warm(String sys, List<Turn> hist) throws Exception {
        List<Turn> h2 = new ArrayList<>();
        for (Turn t : hist) h2.add(new Turn(t.user, clean(t.text)));
        prepare(clean(sys), h2);
    }

    /**
     * رد على آخر رسالة. hist = كل اللي فات (من غير الرسالة الجديدة)، بالترتيب: مستخدم/موديل.
     * بيستنى لحد ما الرد يخلص أو يتوقف.
     */
    public synchronized Result reply(String sys, List<Turn> hist, String text, Sink sink) throws Exception {
        if (engine == null) throw new IllegalStateException("NO_MODEL");
        sys = clean(sys);
        text = clean(text);
        List<Turn> h2 = new ArrayList<>();
        for (Turn t : hist) h2.add(new Turn(t.user, clean(t.text)));
        hist = h2;
        prepare(sys, hist);
        final Result r = new Result();
        final StringBuilder sb = new StringBuilder();
        final Object lock = new Object();
        final boolean[] done = {false};
        final Throwable[] fail = {null};
        stopFlag = false;
        running = conv;
        try {
            conv.sendMessageAsync(text, new MessageCallback() {
                @Override
                public void onMessage(Message m) {
                    String piece = textOf(m);
                    if (piece.isEmpty()) return;
                    String now;
                    synchronized (sb) {
                        sb.append(piece);
                        now = sb.toString();
                    }
                    if (sink != null) {
                        try { sink.text(now); } catch (Exception ignore) { }
                    }
                }

                @Override
                public void onDone() {
                    synchronized (lock) { done[0] = true; lock.notifyAll(); }
                }

                @Override
                public void onError(Throwable t) {
                    synchronized (lock) { fail[0] = t; done[0] = true; lock.notifyAll(); }
                }
            });
            synchronized (lock) {
                while (!done[0]) lock.wait(500);
            }
        } finally {
            running = null;
        }
        synchronized (sb) { r.text = sb.toString(); }
        r.stopped = stopFlag;
        if (fail[0] != null && !stopFlag) {
            // المحادثة ممكن تكون بايظة بعد خطأ: المرة الجاية تتبني من الأول
            closeConv();
            throw new Exception(String.valueOf(fail[0].getMessage()), fail[0]);
        }
        if (stopFlag) {
            // الرد اتقطع: المحادثة جوه الموديل مش هي اللي هتتحفظ، فتتبني من الأول المرة الجاية
            closeConv();
        } else {
            convHist.add(new Turn(true, text));
            convHist.add(new Turn(false, clean(r.text)));
        }
        try {
            BenchmarkInfo b = conv != null ? conv.getBenchmarkInfo() : null;
            if (b != null) {
                r.decodeTps = b.getLastDecodeTokensPerSecond();
                r.prefillTps = b.getLastPrefillTokensPerSecond();
                r.firstTokenSec = b.getTimeToFirstTokenInSecond();
                r.outTokens = b.getLastDecodeTokenCount();
            }
        } catch (Exception | Error ignore) { }
        return r;
    }

    /**
     * المكتبة بتقفل التطبيق كله (abort) لو أي نص داخلها فيه حرف برّه الـBMP زي الإيموجي 😊
     * (اتجرب على 0.19.1). فبيتشال قبل ما يتبعت، والرد اللي طالع منها عادي.
     */
    static String clean(String s) {
        if (s == null) return "";
        StringBuilder b = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); ) {
            int cp = s.codePointAt(i);
            i += Character.charCount(cp);
            if (cp >= 0x10000 || (cp >= 0xD800 && cp <= 0xDFFF)) continue;
            b.appendCodePoint(cp);
        }
        return b.toString();
    }

    static String textOf(Message m) {
        if (m == null || m.getContents() == null) return "";
        StringBuilder s = new StringBuilder();
        for (Content c : m.getContents().getContents()) {
            if (c instanceof Content.Text) s.append(((Content.Text) c).getText());
        }
        return s.toString();
    }
}
