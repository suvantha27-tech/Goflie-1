async function createLink(request, env, cors) {

const body = await request.json();

let title = body.title || ““; let description =”“; let image =”“;

// Fetch OG try {

    const res = await fetch(body.url, {
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    });

    const html = await res.text();

    const find = (property) => {
      const re = new RegExp(
        `<meta[^>]+(?:property|name)=["\']${property}["\'][^>]+content=["\']([^"\']+)["\']`,
        "i"
      );
      return html.match(re)?.[1] || "";
    };

    title = find("og:title") || title;
    description = find("og:description") || "";
    image = find("og:image") || "";

} catch (e) {}

// Upload image to Cloudinary if (image) {

    const form = new FormData();

    form.append("file", image);
    form.append("upload_preset", "Goflie");

    const upload = await fetch(
      `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: form
      }
    );

    if (upload.ok) {

      const data = await upload.json();

      image =

https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload/l_93r5_aphiem,g_center,w_180/${data.public_id}.png;

    }

}

await
env.DB.prepare(INSERT INTO links       (slug, original_url, title, image, description)       VALUES (?, ?, ?, ?, ?))
.bind( body.slug, body.url, title, image, description ) .run();

return Response.json({ success: true },{ headers:cors });

} async function redirectLink(slug, request, env) {

const { results } = await
env.DB.prepare(SELECT         original_url,         title,         image,         description       FROM links       WHERE slug=?       LIMIT 1).bind(slug).all();

if (!results.length) { return new Response(“404 Not Found”, { status:
404 }); }

const link = results[0];

const ua = (request.headers.get(“User-Agent”) || ““).toLowerCase();

const bots = [ “twitterbot”, “facebookexternalhit”, “telegrambot”,
“discordbot”, “linkedinbot”, “slackbot”, “whatsapp”, “googlebot” ];

const isBot = bots.some(bot => ua.includes(bot));

if (isBot) {

    return new Response(`<!DOCTYPE html>

${link.title}
<meta property=“og:description” content=“${link.description || ""}">
<meta property="og:image" content="${link.image}”>
<meta name=“twitter:description” content=“${link.description || ""}">
<meta name="twitter:image" content="${link.image}”>

`, { headers: { “Content-Type”: “text/html;charset=UTF-8” } });

}

return Response.redirect(link.original_url, 302);

} async function fetchOG(request, cors) {

const body = await request.json();

if (!body.url) { return Response.json( { success: false, error: “Missing
URL” }, { headers: cors, status: 400 } ); }

try {

    const res = await fetch(body.url, {
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    });

    const html = await res.text();

    function meta(name) {

      const re = new RegExp(
        `<meta[^>]+(?:property|name)=["\']${name}["\'][^>]+content=["\']([^"]+)["\']`,
        "i"
      );

      const match = html.match(re);

      return match ? match[1] : "";

    }

    const title =
      meta("og:title") ||
      html.match(/<title>(.*?)<\/title>/i)?.[1] ||
      "";

    const description =
      meta("og:description") || "";

    const image =
      meta("og:image") || "";

    return Response.json({
      success: true,
      title,
      description,
      image
    },{
      headers:cors
    });

} catch(err) {

    return Response.json({
      success:false,
      error:err.message
    },{
      headers:cors,
      status:500
    });

}

} async function cloudinaryUpload(imageUrl, env) {

const form = new FormData();

form.append(“file”, imageUrl); form.append(“upload_preset”, “Goflie”);

const res = await fetch(
https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload,
{ method: “POST”, body: form } );

if (!res.ok) { throw new Error(await res.text()); }

const data = await res.json();

return data;

}

function buildPlayThumbnail(publicId, env) {

return
https://res.cloudinary.com/o7hpa74n/image/upload/v1785563163/93r5_aphiem.png;

}

async function saveThumbnail(slug, imageUrl, env) {

await env.DB.prepare(UPDATE links       SET image=?       WHERE slug=?)
.bind(imageUrl, slug) .run();

}

async function addAnalytics(slug, env){

await
env.DB.prepare(UPDATE links       SET clicks = COALESCE(clicks,0)+1       WHERE slug=?)
.bind(slug) .run();

}
