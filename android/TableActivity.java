package ie.riverwise.practice;
import android.app.Activity;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;
import android.os.Bundle;
import android.webkit.*;
import android.view.WindowInsets;
public class TableActivity extends Activity {
 private final java.util.concurrent.ExecutorService io=java.util.concurrent.Executors.newSingleThreadExecutor();
 private WebView view;
 private String endpoint;
 private String request(String body, String pin) throws Exception {
  String[] hosts=HomeHosts.ADDRESS.equals(endpoint) ? new String[]{HomeHosts.ADDRESS,HomeHosts.NAME} : new String[]{HomeHosts.NAME,HomeHosts.ADDRESS};
  for(String host:hosts){
   HttpsURLConnection c=(HttpsURLConnection)new URL("https://"+host+":34954/coach").openConnection(Proxy.NO_PROXY);
   boolean sent=false;
   try {
    c.setInstanceFollowRedirects(false);
    c.setConnectTimeout(3800); c.setReadTimeout(55000);
    c.setDoOutput(true);c.setRequestMethod("POST");
    c.setRequestProperty("Content-Type","application/json");
    c.setRequestProperty("X-Riverwise",getPreferences(0).getString("session",""));
    if(!pin.isEmpty())c.setRequestProperty("X-Pair",pin);
    try(OutputStream out=c.getOutputStream()){out.write(body.getBytes(StandardCharsets.UTF_8));sent=true;}
    int status=c.getResponseCode();
    endpoint=host;
    if(status==401)return "PAIR";
    if(status==429)return "LIMIT";

    String session=c.getHeaderField("X-Session");
    if(session!=null)getPreferences(0).edit().putString("session",session).apply();
    if(status!=200)return "PROVIDER";
    try(BufferedReader br=new BufferedReader(new InputStreamReader(c.getInputStream(),StandardCharsets.UTF_8))){
     StringBuilder result=new StringBuilder();String line;
     while((line=br.readLine())!=null)result.append(line);
     return result.toString();
    }
   }catch(IOException ex){endpoint=null;if(sent)break;}
   finally{c.disconnect();}
  }
  return "OFFLINE";
 }
 public class Coach {
  @JavascriptInterface public boolean paired(){return getPreferences(0).contains("session");}
  @JavascriptInterface public void advise(int id,String body,String pin){
   if(body.length()>12000||pin.length()>6)return;
   io.execute(()->{
    String result;
    try{result=request(body,pin);}catch(Exception failed){result="OFFLINE";}
    final String js="window.onCoachReply("+id+","+JSONObject.quote(result)+")";
    runOnUiThread(()->{if(!isDestroyed())view.evaluateJavascript(js,null);});
   });
  }
 }
 @Override protected void onDestroy(){io.shutdownNow();view.destroy();super.onDestroy();}
 public void onCreate(Bundle saved){
  super.onCreate(saved);
  view=new WebView(this);
  view.addJavascriptInterface(new Coach(),"RiverwiseAndroid");
  view.setBackgroundColor(0xff0e1216);
  if(android.os.Build.VERSION.SDK_INT>=30)view.setOnApplyWindowInsetsListener((v,insets)->{
    android.graphics.Insets edges=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
    v.setPadding(edges.left,edges.top,edges.right,edges.bottom);
    return insets;
  });
  setContentView(view);
  WebSettings s=view.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  view.setWebViewClient(new WebViewClient(){
    public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){return true;}
    public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
      String name=req.getUrl().getLastPathSegment();
      if("riverwise.invalid".equals(req.getUrl().getHost())&&name!=null&&name.matches("[a-zA-Z0-9._-]+")){
        String mime=name.endsWith(".js")?"text/javascript":name.endsWith(".html")?"text/html":name.endsWith(".svg")?"image/svg+xml":name.endsWith(".css")?"text/css":name.endsWith(".woff2")?"font/woff2":"application/json";
        try{return new WebResourceResponse(mime,"UTF-8",getAssets().open(name));}catch(Exception ignored){}
      }
      return new WebResourceResponse("text/plain","UTF-8",null);
    }
  });
  view.loadUrl("https://riverwise.invalid/index.html");
 }
}
