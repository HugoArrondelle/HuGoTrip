import { test, expect } from "@playwright/test";

test("create, plan, reserve, attach, export and import a private copy", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page
    .getByRole("button", {
      name: "Essayer le parcours en Thaïlande",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Compris", exact: true }).click();
  await expect(
    page.getByText("Le fil du voyage", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("21/21", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Journées", exact: true }).click();
  await page
    .getByRole("button", { name: "Déplier le jour 1", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Ajouter une activité", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Nom de l’activité", exact: true })
    .fill("Visiter le Grand Palais");
  await page
    .getByRole("textbox", { name: "Horaire", exact: true })
    .fill("09:30");
  await page
    .getByRole("textbox", { name: "Notes", exact: true })
    .fill("Prévoir une tenue couvrante.");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(
    page.getByText("Visiter le Grand Palais", { exact: true }),
  ).toBeVisible();
  await page.context().setOffline(true);
  await page
    .getByRole("button", { name: "Marquer comme réalisée", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Marquer comme non réalisée",
      exact: true,
    }),
  ).toBeVisible();
  await page.context().setOffline(false);
  // Add a reservation with fixed check-in/check-out, then change the step dates.
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await page.getByRole("button", { name: "Un logement", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Nom du logement", exact: true })
    .fill("Notre hôtel de Bangkok");
  await page
    .getByRole("textbox", { name: "Adresse", exact: true })
    .fill("Bangkok, Thaïlande");
  await page.getByRole("switch", { name: "Réservé", exact: true }).click();
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await page.getByRole("tab", { name: "Lieux", exact: true }).click();
  await expect(
    page.getByText("Notre hôtel de Bangkok", { exact: true }),
  ).toBeVisible();
  // A real local image attachment is included in the exported archive.
  const chooser = page.waitForEvent("filechooser");
  await page
    .getByRole("button", {
      name: "Joindre un document à Notre hôtel de Bangkok",
      exact: true,
    })
    .click();
  await (
    await chooser
  ).setFiles({
    name: "confirmation.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aVxkAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await expect(
    page.getByText("confirmation.png", { exact: true }),
  ).toBeVisible();
  await page.getByText("confirmation.png", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Fermer le document", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Fermer le document", exact: true })
    .click();
  await page.getByRole("tab", { name: "Itinéraire", exact: true }).click();
  await page
    .getByRole("button", { name: "Retirer une nuit à Bangkok", exact: true })
    .first()
    .click();
  await expect(page.getByText(/élément à vérifier/)).toBeVisible();
  await page.getByRole("tab", { name: "Lieux", exact: true }).click();
  await expect(
    page.getByText(
      "Cette réservation ne correspond plus aux dates de l’étape.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByText(/8 mars.*11 mars/)).toBeVisible();
  // Persistent local state survives reload.
  await expect(
    page.getByText("Enregistré sur cet iPhone", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", {
      name: "Ouvrir Trois semaines en Thaïlande",
      exact: true,
    })
    .click();
  await page.getByRole("tab", { name: "Documents", exact: true }).click();
  await expect(
    page.getByText("confirmation.png", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Options du voyage", exact: true })
    .click();
  await page.getByRole("button", { name: "Sombre", exact: true }).click();
  await page.getByRole("button", { name: "Fermer", exact: true }).click();
  await page.screenshot({
    path: testInfo.outputPath("documents-dark.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Options du voyage", exact: true })
    .click();
  const downloading = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Transmettre une copie", exact: true })
    .click();
  const download = await downloading;
  const path = testInfo.outputPath("voyage.hugotrip.zip");
  await download.saveAs(path);
  await page.getByRole("button", { name: "Fermer", exact: true }).click();
  await page
    .getByRole("button", { name: "Tous nos voyages", exact: true })
    .click();
  const importing = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: /Recevoir un voyage/ }).click();
  await (await importing).setFiles(path);
  await page.getByRole("button", { name: "Compris", exact: true }).click();
  await page.getByRole("tab", { name: "Documents", exact: true }).click();
  await expect(
    page.getByText("confirmation.png", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Lieux", exact: true }).click();
  await expect(
    page.getByText("Notre hôtel de Bangkok", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Tous nos voyages", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Ouvrir Trois semaines en Thaïlande",
      exact: true,
    }),
  ).toHaveCount(2);
  expect(errors).toEqual([]);
});

test("manual undated trip, invalid dates and duplicate are usable", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Créer mon premier voyage", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Nom du voyage", exact: true })
    .fill("Un week-end à deux");
  await page
    .getByRole("textbox", { name: "Date de départ (facultative)", exact: true })
    .fill("31/02/2027");
  await page
    .getByRole("button", { name: "Créer mon voyage", exact: true })
    .click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page
    .getByRole("textbox", { name: "Date de départ (facultative)", exact: true })
    .fill("");
  await page
    .getByRole("button", { name: "Créer mon voyage", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Ajouter une étape", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Destination", exact: true })
    .fill("Lisbonne");
  await page
    .getByRole("textbox", { name: "Nombre de nuits", exact: true })
    .fill("2");
  await page
    .getByRole("button", { name: "Enregistrer l’étape", exact: true })
    .click();
  await expect(page.getByText("Jour 1 → 3", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Options du voyage", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Dupliquer ce voyage", exact: true })
    .click();
  await expect(
    page.getByText("Un week-end à deux · copie", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Tous nos voyages", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Ouvrir Un week-end à deux",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Ouvrir Un week-end à deux · copie",
      exact: true,
    }),
  ).toBeVisible();
});

test("new trips display an interactive globe and destinations fill coordinates automatically", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Créer mon premier voyage", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Nom du voyage", exact: true })
    .fill("Autour du monde");
  await page
    .getByRole("button", { name: "Créer mon voyage", exact: true })
    .click();
  const map = page.frameLocator('iframe[title="Carte du voyage"]');
  await expect(map.locator("canvas")).toBeVisible();
  await page
    .getByRole("button", { name: "Ajouter une étape", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Destination", exact: true })
    .fill("Chiang Mai");
  await page
    .getByRole("button", { name: "Choisir Chiang Mai, Thaïlande", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Latitude (facultative)", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Enregistrer l’étape", exact: true })
    .click();
  await expect(
    map.getByRole("button", { name: "Chiang Mai", exact: true }),
  ).toBeVisible();
  await page.route("https://photon.komoot.io/api/**", (route) =>
    route.fulfill({
      json: {
        features: [
          {
            geometry: { coordinates: [2.1734, 41.3851] },
            properties: {
              name: "Barceloneta",
              state: "Catalogne",
              country: "Espagne",
            },
          },
        ],
      },
    }),
  );
  await page
    .getByRole("button", { name: "Ajouter une étape", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Destination", exact: true })
    .fill("Barceloneta");
  await page
    .getByRole("button", { name: "Rechercher une destination", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Choisir Barceloneta, Catalogne, Espagne",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Enregistrer l’étape", exact: true })
    .click();
  await expect(
    map.getByRole("button", { name: "Barceloneta", exact: true }),
  ).toBeVisible();
});

test("a basemap authorization failure preserves trip points and navigation", async ({
  page,
}) => {
  const oldRequests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("cartocdn")) oldRequests.push(r.url());
  });
  await page.route("https://tiles.openfreemap.org/**", (r) =>
    r.fulfill({ status: 401, body: "API key required" }),
  );
  await page.goto("/");
  await page
    .getByRole("button", {
      name: "Essayer le parcours en Thaïlande",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Compris", exact: true }).click();
  const map = page.frameLocator('iframe[title="Carte du voyage"]');
  await expect(map.locator("#status")).toContainText("détails indisponibles");
  await expect(
    map.getByRole("button", { name: "Chiang Mai", exact: true }),
  ).toBeVisible();
  await map.getByRole("button", { name: "Chiang Mai", exact: true }).click();
  await expect(page.getByText("11 MARS", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Ajouter une activité à cette journée",
      exact: true,
    }),
  ).toBeVisible();
  expect(oldRequests).toEqual([]);
});

test("planned nights, simple/detail itinerary and daily accordion stay consistent", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Créer mon premier voyage", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Nom du voyage", exact: true })
    .fill("Trois semaines à deux");
  await page
    .getByRole("textbox", { name: "Date de départ (facultative)", exact: true })
    .fill("08/03/2027");
  await page
    .getByRole("textbox", {
      name: "Nombre de nuits prévues (facultatif)",
      exact: true,
    })
    .fill("21");
  await page
    .getByRole("button", { name: "Créer mon voyage", exact: true })
    .click();
  await expect(page.getByText("0/21", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Ajouter une étape", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Destination", exact: true })
    .fill("Bangkok");
  await page
    .getByRole("textbox", { name: "Nombre de nuits", exact: true })
    .fill("3");
  await page
    .getByRole("button", { name: "Enregistrer l’étape", exact: true })
    .click();
  await expect(page.getByText("3/21", { exact: true })).toBeVisible();
  await expect(
    page.getByText("18 nuits à planifier", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Ajouter un logement à Bangkok",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Détaillé", exact: true }).click();
  await page
    .getByRole("button", { name: "Ajouter un logement à Bangkok", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Nom du logement", exact: true })
    .fill("Notre hôtel");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(
    page.getByText("Notre hôtel", { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Simple", exact: true }).click();
  await expect(page.getByText("Notre hôtel", { exact: true })).toHaveCount(0);
  await page.getByRole("tab", { name: "Journées", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Déplier le jour 22", exact: true }),
  ).toBeAttached();
  await expect(
    page.getByText("Arrivée à Bangkok", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Déplier le jour 1", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Déplier le jour 4", exact: true })
    .click();
  await expect(
    page.getByText(
      "Cette journée fait partie du voyage, mais sa destination reste à définir.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Afficher le jour 1", exact: true })
    .click();
  await expect(
    page.getByText("Notre hôtel", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Ajouter une activité à cette journée",
      exact: true,
    }),
  ).toBeVisible();
});
