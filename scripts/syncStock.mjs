import Airtable from "airtable";
import { algoliasearch } from "algoliasearch";

const {
  AIRTABLE_TOKEN,
  AIRTABLE_BASE_ID,
  AIRTABLE_TABLE,
  ALGOLIA_APP_ID,
  ALGOLIA_ADMIN_KEY,
  ALGOLIA_INDEX,
} = process.env;

if (
  !AIRTABLE_TOKEN || !AIRTABLE_BASE_ID || !AIRTABLE_TABLE ||
  !ALGOLIA_APP_ID || !ALGOLIA_ADMIN_KEY || !ALGOLIA_INDEX
) {
  throw new Error("Faltan variables de entorno en .env.local");
}

const table = new Airtable({ apiKey: AIRTABLE_TOKEN }).base(AIRTABLE_BASE_ID)(
  AIRTABLE_TABLE
);
const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_ADMIN_KEY);

const records = await table.select({ fields: ["Name", "In stock"] }).all();
const objects = records.map((record) => ({
  objectID: record.id,
  inStock: Boolean(record.get("In stock")),
}));

await client.setSettings({
  indexName: ALGOLIA_INDEX,
  indexSettings: { attributesForFaceting: ["filterOnly(inStock)"] },
});

await client.partialUpdateObjects({
  indexName: ALGOLIA_INDEX,
  objects,
  createIfNotExists: false,
  waitForTasks: true,
});

const withStock = objects.filter((object) => object.inStock).length;
console.log(`Listo: ${objects.length} productos, ${withStock} con stock`);