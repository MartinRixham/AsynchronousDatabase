import { Binding, Click, Visible } from "@datumjs/datum";
import html from "~/html/table/newTable.html?url";

import NewDependency from "./NewDependency";

export default class NewTable {

	name = "";

	newDependency = null;

	dependencies = [];

	generatorUrl = "";

	serverError;

	updated;

	#fetchPage;

	#getTables;

	#client;

	#onNewTable;

	#onCancel;

	#tables;

	constructor(fetchPage, getTables, client, onNewTable, onCancel) {

		this.#fetchPage = fetchPage;
		this.#getTables = getTables;
		this.#client = client;
		this.#onNewTable = onNewTable;
		this.#onCancel = onCancel;
	}

	async onBind(element) {

		this.#fetchPage(element, html);
		this.#tables = await this.#getTables();

		if (this.#tables.length) {

			this.newDependency =
				new NewDependency(
					0,
					this.#tables,
					this.#addDependency.bind(this),
					this.#removeDependency.bind(this));
		}
	}

	title = new Binding({
		value: value => {

			if (value != undefined) {

				this.name = value;
				this.updated = true;
			}

			return this.name;
		},
		classes: {
			"input-error": () => !this.#isValid() && this.updated
		}
	});

	dependencyTitle = new Visible(() => {

		return this.#tables.length;
	})

	// A table derived from others has to say what derives it, so the field is there once it has a
	// dependency and the table cannot be saved without it.
	generatorTitle = new Visible(() => this.dependencies.length > 0);

	generator = new Binding({
		value: value => {

			if (value != undefined) {

				this.generatorUrl = value;
				this.updated = true;
			}

			return this.generatorUrl;
		},
		visible: () => this.dependencies.length > 0,
		classes: {
			"input-error": () => !this.#hasGenerator() && this.updated
		}
	});

	save = new Binding({
		click: async () => {

			if (this.#isValid()) {

				const result = await this.#client.putTable(this);

				if (result && result.error) {

					this.serverError = result.error;
				}
				else {

					this.#onNewTable(this)
				}
			}

			this.updated = true;
		},
		classes: {
			disabled: () => !this.#isValid()
		}
	});

	cancel = new Click(() => this.#onCancel());

	error = new Binding({
		text: () => this.serverError
	});

	#isValid() {

		return this.name.length > 0 && this.#hasGenerator();
	}

	#hasGenerator() {

		return !this.dependencies.length || this.generatorUrl.length > 0;
	}

	#addDependency(dependency) {

		this.dependencies.push(dependency);
		this.#resetNewDependency();
	}

	#removeDependency(name) {

		for (let i = this.dependencies.length - 1; i >= 0; i--) {

			if (this.dependencies[i].name == name) {

				this.dependencies.splice(i, 1);
			}
		}

		this.#resetNewDependency();
	}

	#resetNewDependency() {

		if (this.dependencies.length < 2) {

			const options = 
				this.#tables.filter(table => !this.dependencies.map(dependency => dependency.name).includes(table));

			if (options.length) {

				this.newDependency =
					new NewDependency(
						this.dependencies.length,
						options,
						this.#addDependency.bind(this),
						this.#removeDependency.bind(this));
			}
			else {

				this.newDependency = null;
			}
		}
		else {

			this.newDependency = null;
		}
	}

	toJSON() {

		const json = {
			name: this.name,
			dependencies: this.dependencies.map(dependency => dependency.toJSON())
		};

		if (this.generatorUrl.length) {

			json.generator = this.generatorUrl;
		}

		return json;
	}
}
