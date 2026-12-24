import { expect, test } from "@playwright/test";
import { expectSoundPage, signIn } from "./helpers.js";

const PUBLIC_PAGES = [
  ["/", "Someone already learned this the hard way"],
  ["/lessons", "Browse lessons"],
  ["/pricing", "Pay once, read everything"],
  ["/login", "Sign in"],
  ["/register", "Create your account"],
  ["/reset-password", "Reset your password"],
  ["/meet-the-developer", "Hi, I am MS Hossen"],
  ["/privacy", "Privacy policy"],
  ["/terms", "Terms of use"],
  ["/nowhere", "There is no page at this address"],
];

for (const theme of ["light", "dark"]) {
  test(`public pages are sound in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    for (const [path, heading] of PUBLIC_PAGES) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
      await page.waitForLoadState("networkidle");
      await expectSoundPage(page);
    }
  });

  test(`signed-in pages are sound in the ${theme} theme`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await signIn(page, "admin");
    for (const [path, heading] of [
      ["/dashboard", "Hello, Admin"],
      ["/dashboard/add-lesson", "Write a lesson"],
      ["/dashboard/my-lessons", "My lessons"],
      ["/dashboard/my-favorites", "Saved lessons"],
      ["/dashboard/profile", "Profile"],
      ["/dashboard/admin", "Site overview"],
      ["/dashboard/admin/manage-users", "Members"],
      ["/dashboard/admin/manage-lessons", "All lessons"],
      ["/dashboard/admin/reported-lessons", "Reports"],
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
      await page.waitForLoadState("networkidle");
      await expectSoundPage(page);
    }
  });
}

test("choosing a tone shows a lesson in that tone", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Humorous", { exact: true }).first().click();
  await expect(
    page.getByRole("heading", { name: /cut your own hair/ }).first(),
  ).toBeVisible();
  await page.getByRole("link", { name: "Read this lesson" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /cut your own hair/,
  );
  await expect(page.getByText("The hat was a second problem.")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expectSoundPage(page);
});

test("search and filters live in the address", async ({ page }) => {
  await page.goto("/lessons");
  await page.getByLabel("Search").fill("lend money");
  await expect(page).toHaveURL(/search=lend/);
  await expect(page.getByText("1 lesson", { exact: true })).toBeVisible();
  await page.getByLabel("Topic").selectOption("Health");
  await expect(page.getByText("No lessons match")).toBeVisible();
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(page).toHaveURL(/\/lessons$/);
});

test("premium text stays on the server for free readers", async ({ page }) => {
  await signIn(page, "tomal");
  await page.goto("/lessons?search=new+manager");
  await page.getByRole("link", { name: /every new manager/ }).click();
  await expect(
    page.getByRole("heading", { name: "This lesson is for Premium members" }),
  ).toBeVisible();
  expect(await page.content()).not.toContain("MEMBERS-ONLY-TEXT");
});

test("a new member can write, edit, discuss and delete", async ({ page }, { project }) => {
  test.slow();
  const email = `rafi-${project.name}-${Date.now()}@example.com`;
  await page.goto("/dashboard/add-lesson");
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Name").fill("Rafi Ahmed");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("a-long-password");
  await page.getByRole("button", { name: "Create account" }).click();

  // Straight back to the page that asked for an account.
  await expect(page).toHaveURL(/add-lesson$/);
  const title = `Check the train time twice ${email}`;
  await page.getByLabel("What did you learn?").fill(title);
  await page
    .getByLabel("What happened?")
    .fill('I missed it. <script>window.hacked = true</script>');
  await page.reload();
  await expect(page.getByLabel("What did you learn?")).toHaveValue(title);
  await page.getByLabel("Tone").selectOption("Cautionary");
  await page.getByRole("button", { name: "Publish lesson" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.getByRole("link", { name: "Rafi Ahmed", exact: true }).first()).toBeVisible();
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();

  await page.getByRole("button", { name: /^Like/ }).first().click();
  await expect(page.getByRole("button", { name: /^Like/ }).first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByLabel("Add a comment").fill("Still annoyed.");
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(page.getByText("Still annoyed.")).toBeVisible();

  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Who can see it").selectOption("Private");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Only you can see this")).toBeVisible();

  await page.getByRole("button", { name: "Delete", exact: true }).first().click();
  await page.getByRole("button", { name: "Delete lesson" }).click();
  await expect(page.getByText("You have not written a lesson yet")).toBeVisible();

  await page.goto("/dashboard/profile");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByLabel(/to confirm/).fill(email);
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("members cannot open admin pages", async ({ page }) => {
  await signIn(page, "tomal");
  await page.goto("/dashboard/admin/manage-users");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("sign-in never redirects to another site", async ({ page }) => {
  await page.goto("/login?redirect=//evil.example");
  await page.getByLabel("Email").fill("tomal@example.com");
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/127\.0\.0\.1:4173\/dashboard$/);
});
