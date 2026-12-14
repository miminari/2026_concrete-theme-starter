import { LitElement } from 'lit';

/**
 * Light DOM enhancement: the markup (button + panel) is rendered by PHP.
 * This element only adds behavior and ARIA, so content works without JS
 * and Tailwind classes in the template apply as usual.
 *
 *   <strk-disclosure>
 *     <button type="button" data-trigger>Title</button>
 *     <div data-panel>Content</div>
 *   </strk-disclosure>
 */
export class StarterDisclosure extends LitElement {
	static properties = {
		open: { type: Boolean, reflect: true },
	};

	declare open: boolean;

	#trigger: HTMLButtonElement | null = null;
	#panel: HTMLElement | null = null;

	constructor() {
		super();
		this.open = false;
	}

	// Render into the element itself (no Shadow DOM).
	protected createRenderRoot() {
		return this;
	}

	connectedCallback() {
		super.connectedCallback();
		this.#trigger = this.querySelector<HTMLButtonElement>('[data-trigger]');
		this.#panel = this.querySelector<HTMLElement>('[data-panel]');
		if (!this.#trigger || !this.#panel) {
			return;
		}
		this.#panel.id ||= `disclosure-${crypto.randomUUID()}`;
		this.#trigger.setAttribute('aria-controls', this.#panel.id);
		this.#trigger.addEventListener('click', this.#toggle);
	}

	disconnectedCallback() {
		this.#trigger?.removeEventListener('click', this.#toggle);
		super.disconnectedCallback();
	}

	protected updated() {
		this.#trigger?.setAttribute('aria-expanded', String(this.open));
		if (this.#panel) {
			this.#panel.hidden = !this.open;
		}
	}

	#toggle = () => {
		this.open = !this.open;
	};
}

customElements.define('strk-disclosure', StarterDisclosure);
