package com.parchmentblitz.app;

import android.app.Activity;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup.LayoutParams;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingFlowParams.ProductDetailsParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.ProductDetails.OneTimePurchaseOfferDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryProductDetailsParams.Product;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Muestra los paquetes de diamantes con el precio en la moneda del jugador y abre el cobro de Google Play.
 * El juego la abre con parchmentblitz://comprar?usuario=(id de la cuenta)&idioma=(es|en)
 */
public class StoreActivity extends Activity {
    private static final int[] PACKS = { 100, 300, 700, 1600 }; // productos diamantes_100, diamantes_300…
    private static final int WOOD = 0xFF2C1E16, PLATE = 0xFF5D4037, GOLD = 0xFFD4AF37, CREAM = 0xFFFBEECB;

    private BillingClient client;
    private String user;
    private boolean english;
    private LinearLayout page;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        Uri link = getIntent().getData();
        String language = link == null ? null : link.getQueryParameter("idioma");
        english = "en".equals(language);
        try {
            user = UUID.fromString(link.getQueryParameter("usuario")).toString();
        } catch (RuntimeException e) { // enlace incompleto: sin cuenta no habría a quién dar los diamantes
            finish();
            return;
        }

        page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setGravity(Gravity.CENTER);
        page.setPadding(dp(20), dp(12), dp(20), dp(12));
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setFitsSystemWindows(true); // deja libres la barra de estado y la de navegación
        scroll.setBackgroundColor(WOOD);
        scroll.addView(page, new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
        setContentView(scroll);

        showWaiting(null);
        client = Purchases.client(this, this::onPurchases);
        Purchases.connect(client, connected -> {
            if (isFinishing()) return;
            if (connected) Purchases.deliverPending(client, delivered -> loadPacks()); // por si quedó algo sin entregar
            else showUnavailable();
        });
    }

    @Override
    protected void onDestroy() {
        if (client != null && isFinishing()) client.endConnection();
        super.onDestroy();
    }

    private void loadPacks() {
        List<Product> products = new ArrayList<>();
        for (int diamonds : PACKS) {
            products.add(Product.newBuilder().setProductId("diamantes_" + diamonds).setProductType(ProductType.INAPP).build());
        }
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products).build(),
            (result, found) -> runOnUiThread(() -> {
                if (!isFinishing()) showPacks(found.getProductDetailsList());
            }));
    }

    /** Un paquete por columna: diamantes, cuánto más rinde que el primero y precio. */
    private void showPacks(List<ProductDetails> found) {
        page.removeAllViews();
        addTitle(english ? "Diamonds" : "Diamantes");
        int columns = getResources().getConfiguration().screenWidthDp >= 560 ? PACKS.length : 2;
        LinearLayout row = null;
        double firstRate = 0;
        int shown = 0;
        for (int diamonds : PACKS) {
            for (ProductDetails details : found) {
                OneTimePurchaseOfferDetails offer = offer(details);
                if (!details.getProductId().equals("diamantes_" + diamonds) || offer == null) continue;
                if (shown++ % columns == 0) {
                    row = new LinearLayout(this);
                    page.addView(row, row(12));
                }
                double rate = diamonds / (double) Math.max(1, offer.getPriceAmountMicros());
                if (firstRate == 0) firstRate = rate;
                addPack(row, diamonds, Math.round((float) (rate / firstRate - 1) * 100), offer.getFormattedPrice(), v -> buy(details, offer));
            }
        }
        if (shown == 0) {
            showUnavailable();
            return;
        }
        addText(english ? "Google Play handles the payment. Diamonds are added to your ParchmentBlitz account."
            : "Google Play se encarga del pago. Los diamantes se suman a tu cuenta de ParchmentBlitz.");
        addButton(page, english ? "Back to the game" : "Volver al juego", false, v -> finish(), row(14));
    }

    private static OneTimePurchaseOfferDetails offer(ProductDetails details) {
        List<OneTimePurchaseOfferDetails> offers = details.getOneTimePurchaseOfferDetailsList();
        return offers == null || offers.isEmpty() ? details.getOneTimePurchaseOfferDetails() : offers.get(0);
    }

    private void addPack(LinearLayout row, int diamonds, long extra, String price, View.OnClickListener action) {
        LinearLayout pack = new LinearLayout(this);
        pack.setOrientation(LinearLayout.VERTICAL);
        pack.setGravity(Gravity.CENTER_HORIZONTAL);
        pack.setPadding(dp(10), dp(12), dp(10), dp(10));
        pack.setBackground(plate(0xFF3E2723));
        ImageView gem = new ImageView(this);
        gem.setImageResource(R.drawable.diamond);
        pack.addView(gem, new LinearLayout.LayoutParams(dp(52), dp(46)));
        TextView amount = text(String.valueOf(diamonds), 26, GOLD);
        amount.setTypeface(Typeface.SERIF, Typeface.BOLD);
        amount.setContentDescription(diamonds + (english ? " diamonds" : " diamantes"));
        pack.addView(amount);
        pack.addView(text(extra < 5 ? "" : english ? extra + "% more" : extra + " % más", 14, CREAM));
        addButton(pack, price, true, action, row(8));
        LinearLayout.LayoutParams place = new LinearLayout.LayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
        place.setMargins(dp(5), 0, dp(5), 0);
        row.addView(pack, place);
    }

    private void buy(ProductDetails details, OneTimePurchaseOfferDetails offer) {
        ProductDetailsParams.Builder product = ProductDetailsParams.newBuilder().setProductDetails(details);
        if (offer.getOfferToken() != null) product.setOfferToken(offer.getOfferToken());
        client.launchBillingFlow(this, BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(List.of(product.build()))
            .setObfuscatedAccountId(user) // viaja firmado: el servidor sabe a qué cuenta dar los diamantes
            .build());
    }

    private void onPurchases(BillingResult result, List<Purchase> purchases) {
        runOnUiThread(() -> {
            if (isFinishing()) return;
            int code = result.getResponseCode();
            if (code == BillingResponseCode.USER_CANCELED) return;
            if (code == BillingResponseCode.ITEM_ALREADY_OWNED) { // una compra anterior quedó sin entregar
                showWaiting(english ? "Delivering your diamonds…" : "Entregando tus diamantes…");
                Purchases.deliverPending(client, this::showResult);
            } else if (code != BillingResponseCode.OK || purchases == null) {
                showMessage(english ? "The purchase was not completed" : "La compra no se completó",
                    english ? "You can try again." : "Puedes intentarlo otra vez.");
            } else if (purchases.stream().anyMatch(p -> p.getPurchaseState() == Purchase.PurchaseState.PENDING)) {
                showMessage(english ? "Payment pending" : "Pago pendiente",
                    english ? "When Google confirms it, open the app and you will get your diamonds."
                        : "Cuando Google lo confirme, abre la app y recibirás tus diamantes.");
            } else {
                showWaiting(english ? "Delivering your diamonds…" : "Entregando tus diamantes…");
                Purchases.deliver(client, purchases, this::showResult);
            }
        });
    }

    private void showResult(boolean delivered) {
        if (isFinishing()) return;
        if (delivered) finish(); // el juego muestra el saldo nuevo
        else showMessage(english ? "Your purchase is safe" : "Tu compra está a salvo",
            english ? "We could not deliver the diamonds yet. Close the app and open it again with internet to receive them."
                : "Aún no pudimos entregar los diamantes. Cierra la app y ábrela otra vez con internet para recibirlos.");
    }

    private void showUnavailable() {
        showMessage(english ? "The shop is not available" : "La compra no está disponible",
            english ? "Check that you are signed in to Google Play and connected to the internet."
                : "Revisa que tengas tu cuenta en Google Play y conexión a internet.");
    }

    private void showMessage(String title, String text) {
        page.removeAllViews();
        addTitle(title);
        addText(text);
        addButton(page, english ? "Back to the game" : "Volver al juego", true, v -> finish(), row(14));
    }

    private void showWaiting(String text) {
        page.removeAllViews();
        ProgressBar bar = new ProgressBar(this);
        bar.setIndeterminateTintList(ColorStateList.valueOf(GOLD));
        page.addView(bar);
        if (text != null) addText(text);
    }

    private void addTitle(String title) {
        TextView view = text(title, 26, GOLD);
        view.setTypeface(Typeface.SERIF, Typeface.BOLD);
        page.addView(view);
    }

    private void addText(String text) {
        page.addView(text(text, 16, CREAM), row(12));
    }

    private TextView text(String text, int size, int color) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTypeface(Typeface.SERIF);
        view.setTextSize(size);
        view.setTextColor(color);
        view.setGravity(Gravity.CENTER);
        return view;
    }

    private void addButton(LinearLayout parent, String text, boolean filled, View.OnClickListener action, LinearLayout.LayoutParams place) {
        Button button = new Button(this);
        button.setText(text);
        button.setAllCaps(false);
        button.setTypeface(Typeface.SERIF, Typeface.BOLD);
        button.setTextSize(17);
        button.setTextColor(CREAM);
        button.setMinHeight(dp(48));
        button.setMinimumHeight(dp(48));
        button.setPadding(dp(4), 0, dp(4), 0);
        button.setStateListAnimator(null);
        button.setBackground(new RippleDrawable(ColorStateList.valueOf(0x55FFFFFF), plate(filled ? PLATE : WOOD), null));
        button.setOnClickListener(action);
        parent.addView(button, place);
    }

    private GradientDrawable plate(int color) {
        GradientDrawable plate = new GradientDrawable();
        plate.setColor(color);
        plate.setCornerRadius(dp(8));
        plate.setStroke(dp(2), GOLD);
        return plate;
    }

    private LinearLayout.LayoutParams row(int gap) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
        params.topMargin = dp(gap);
        return params;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
