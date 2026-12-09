// Vercel Serverless Function — reseñas automáticas de Google (Places API "New").
// Variables de entorno necesarias en Vercel:
//   GOOGLE_PLACES_API_KEY  → clave de API con "Places API (New)" activada
//   GOOGLE_PLACE_ID        → Place ID de la ficha de Google Business de Pinomar
// La respuesta se cachea en el CDN 12 h, así que las reseñas nuevas aparecen solas.

module.exports = async (req, res) => {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (!key || !placeId) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).end(JSON.stringify({ error: "not_configured" }));
  }

  try {
    const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=es`;
    const r = await fetch(url, {
      headers: {
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,reviews",
      },
    });
    if (!r.ok) throw new Error("places_" + r.status);
    const d = await r.json();

    const reviews = (d.reviews || [])
      .filter((v) => (v.rating || 0) >= 4 && (v.text?.text || v.originalText?.text))
      .map((v) => ({
        author: v.authorAttribution?.displayName || "",
        photo: v.authorAttribution?.photoUri || "",
        rating: v.rating,
        when: v.relativePublishTimeDescription || "",
        text: (v.text?.text || v.originalText?.text || "").slice(0, 600),
      }));

    res.setHeader("Cache-Control", "public, s-maxage=43200, stale-while-revalidate=86400");
    return res.status(200).end(
      JSON.stringify({
        rating: d.rating ? Math.round(d.rating * 10) / 10 : null,
        total: d.userRatingCount || reviews.length,
        mapsUrl: d.googleMapsUri || null,
        writeUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
        reviews,
      })
    );
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).end(JSON.stringify({ error: "upstream" }));
  }
};
