import Airtable from "airtable";
import { algoliasearch } from "algoliasearch";
import { v2 as cloudinary } from "cloudinary";

const {
  AIRTABLE_TOKEN,
  AIRTABLE_BASE_ID,
  AIRTABLE_TABLE,
  ALGOLIA_APP_ID,
  ALGOLIA_ADMIN_KEY,
  ALGOLIA_INDEX,
  CLOUDINARY_URL,
} = process.env;

if (
  !AIRTABLE_TOKEN || !AIRTABLE_BASE_ID || !AIRTABLE_TABLE ||
  !ALGOLIA_APP_ID || !ALGOLIA_ADMIN_KEY || !ALGOLIA_INDEX ||
  !CLOUDINARY_URL
) {
  throw new Error("Faltan variables de entorno en .env.local");
}

const dryRun = process.argv.includes("--dry");

const table = new Airtable({ apiKey: AIRTABLE_TOKEN }).base(AIRTABLE_BASE_ID)(
  AIRTABLE_TABLE
);
const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_ADMIN_KEY);

const toImage = (url) => ({ url });

const records = await table.select({ fields: ["Name", "Images"] }).all();
const objects = [];

for (const record of records) {
  const attachments = record.get("Images") ?? [];
  const images = [];

  for (const [index, attachment] of attachments.entries()) {
    const publicId = index === 0 ? record.id : `${record.id}-${index}`;
    const result = await cloudinary.uploader.upload(attachment.url, {
      folder: "products",
      public_id: publicId,
      overwrite: true,
    });
    images.push(toImage(result.secure_url));
  }

  console.log(`${record.get("Name")}: ${images.length} foto(s) subida(s)`);
  if (images.length > 0) {
    objects.push({ objectID: record.id, Images: images });
  }
}

if (dryRun) {
  console.log(JSON.stringify(objects.slice(0, 2), null, 2));
  console.log("Modo prueba: no se actualizó Algolia");
} else {
  await client.partialUpdateObjects({
    indexName: ALGOLIA_INDEX,
    objects,
    createIfNotExists: false,
    waitForTasks: true,
  });
  console.log(`Listo: ${objects.length} productos con fotos actualizadas`);
}