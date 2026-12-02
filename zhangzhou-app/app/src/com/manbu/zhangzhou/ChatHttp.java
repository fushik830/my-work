package com.manbu.zhangzhou;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * 聊天接口的 HTTPS 调用（OpenAI 兼容：/v1/chat/completions）。
 * 放在 Java 侧发起请求，避免 WebView 里的跨域限制，也避免把 Key 暴露在页面请求里。
 */
public final class ChatHttp {

    private ChatHttp() {
    }

    public static String chat(String payload) {
        HttpURLConnection conn = null;
        try {
            JSONObject req = new JSONObject(payload);
            String base = req.optString("baseUrl", "").trim();
            while (base.endsWith("/")) {
                base = base.substring(0, base.length() - 1);
            }
            String endpoint;
            if (base.endsWith("/chat/completions")) {
                endpoint = base;
            } else if (base.matches(".*?/v\\d+$")) {
                endpoint = base + "/chat/completions";
            } else {
                endpoint = base + "/v1/chat/completions";
            }

            JSONObject body = new JSONObject();
            body.put("model", req.optString("model", ""));
            body.put("messages", req.optJSONArray("messages"));
            body.put("temperature", req.optDouble("temperature", 0.6));
            body.put("max_tokens", req.optInt("maxTokens", 1000));
            body.put("stream", false);

            byte[] bytes = body.toString().getBytes("UTF-8");
            conn = (HttpURLConnection) new URL(endpoint).openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(20000);
            conn.setReadTimeout(75000);
            conn.setDoOutput(true);
            conn.setUseCaches(false);
            conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            conn.setRequestProperty("Accept", "application/json");
            conn.setRequestProperty("Accept-Encoding", "identity");
            conn.setRequestProperty("Authorization", "Bearer " + req.optString("apiKey", ""));
            conn.setFixedLengthStreamingMode(bytes.length);

            OutputStream os = conn.getOutputStream();
            os.write(bytes);
            os.flush();
            os.close();

            int code = conn.getResponseCode();
            InputStream is = (code >= 200 && code < 300)
                    ? conn.getInputStream() : conn.getErrorStream();
            String text = readAll(is);

            if (code < 200 || code >= 300) {
                JSONObject err = new JSONObject();
                err.put("ok", false);
                err.put("status", code);
                err.put("error", errorMessage(text, code));
                return err.toString();
            }

            JSONObject resp = new JSONObject(text);
            String content = "";
            JSONArray choices = resp.optJSONArray("choices");
            if (choices != null && choices.length() > 0) {
                JSONObject c0 = choices.optJSONObject(0);
                if (c0 != null) {
                    JSONObject msg = c0.optJSONObject("message");
                    if (msg != null) {
                        content = msg.optString("content", "");
                    }
                    if (content.length() == 0) {
                        content = c0.optString("text", "");
                    }
                }
            }
            if (content == null || content.trim().length() == 0) {
                JSONObject err = new JSONObject();
                err.put("ok", false);
                err.put("status", 0);
                err.put("error", "模型返回了空内容");
                return err.toString();
            }

            JSONObject ok = new JSONObject();
            ok.put("ok", true);
            ok.put("content", content);
            return ok.toString();

        } catch (Exception e) {
            try {
                JSONObject err = new JSONObject();
                err.put("ok", false);
                err.put("status", 0);
                String msg = e.getMessage();
                err.put("error", "网络请求失败：" + (msg == null ? e.getClass().getSimpleName() : msg));
                return err.toString();
            } catch (Exception ignored) {
                return "{\"ok\":false,\"status\":0,\"error\":\"网络请求失败\"}";
            }
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static String readAll(InputStream is) throws Exception {
        if (is == null) return "";
        BufferedReader br = new BufferedReader(new InputStreamReader(is, "UTF-8"));
        StringBuilder sb = new StringBuilder();
        char[] buf = new char[4096];
        int n;
        while ((n = br.read(buf)) > 0) {
            sb.append(buf, 0, n);
            if (sb.length() > 2 * 1024 * 1024) break;
        }
        br.close();
        return sb.toString();
    }

    private static String errorMessage(String body, int code) {
        try {
            JSONObject obj = new JSONObject(body);
            JSONObject error = obj.optJSONObject("error");
            if (error != null) {
                String m = error.optString("message", "");
                if (m.length() > 0) return m;
            }
            String m = obj.optString("message", "");
            if (m.length() > 0) return m;
        } catch (Exception ignored) {
        }
        String clean = body == null ? "" : body.replaceAll("\\s+", " ").trim();
        if (clean.length() > 180) clean = clean.substring(0, 180) + "…";
        if (clean.length() == 0) clean = "服务器返回 HTTP " + code;
        return clean;
    }
}
