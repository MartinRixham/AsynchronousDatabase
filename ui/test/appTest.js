import { describe, test, expect } from "vitest";
import DatabaseClient from "./FakeDatabaseClient";
import App from "~/js/App";

describe("app", () => {

	test("cancel new table", async () => {

		const client = new DatabaseClient();
		const app = new App(client, () => {});

		client.putTable({ name: "first table", dependencies: [] });
		client.putTable({ name: "second table", dependencies: ["first table"] });

		app.onBind();
		await app.page.onBind();

		app.page.newTableButton().click();

		await app.page.newTable.onBind();

		app.page.newTable.cancel().click();

		expect(app.page.newTable).toBeFalsy();
		expect(app.page.tables.length).toBe(2);
		expect(app.page.tableGraph.length).toBe(2);
	});

	test("open and close side bar", async () => {

		const client = new DatabaseClient();
		const app = new App(client, () => {});

		client.putTable({ name: "first table", dependencies: [] });
		client.putTable({ name: "second table", dependencies: ["first table"] });

		app.onBind();
		await app.page.onBind();

		await app.page.tables[0].box().click();

		expect(app.sideBar.title().text()).toBe("first table");

		app.sideBar.cancel().click();

		expect(app.sideBar).toBeFalsy();
	});
});
