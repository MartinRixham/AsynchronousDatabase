import html from "~/html/app.html?url";
import Node from "./Node";
import Tables from "./table/Tables";

export default class App {

	page = null;

	sideBar = null;

	nodeDetails = null;

	#client;

	#fetchPage;

	constructor(client, fetchPage) {

		this.#client = client;
		this.#fetchPage = fetchPage;
	}

	onBind(element) {

		this.#fetchPage(element, html);
	
		this.page =
			new Tables(
				this.#fetchPage,
				this.#client,
				{
					open: this.#setSideBar.bind(this),
					cancel: this.#closeSideBar.bind(this)
				});

		this.nodeDetails = new Node(this.#fetchPage, this.#client);
	}

	#setSideBar(component) {

		this.sideBar = component;
	}

	#closeSideBar() {

		this.sideBar = null;
	}
}
