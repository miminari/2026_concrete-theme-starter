import { LitElement, css, html, unsafeCSS } from 'lit';
import shadowCss from '../../styles/shadow.css?inline';

/**
 * Shadow DOM widget: an on/off switch that takes part in <form> like a checkbox.
 * The slotted text is inside the button, so it becomes the accessible name.
 *
 *   <strk-switch name="newsletter" checked>Receive the newsletter</strk-switch>
 */
export class StarterSwitch extends LitElement {
	static formAssociated = true;

	static properties = {
		checked: { type: Boolean, reflect: true },
		disabled: { type: Boolean, reflect: true },
		value: { type: String },
	};

	static shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

	// Tailwind utilities for the shadow root. Tokens are not re-declared here (see styles/shadow.css).
	static styles = [
		unsafeCSS(shadowCss),
		css`
			:host {
				display: inline-block;
			}
		`,
	];

	declare checked: boolean;
	declare disabled: boolean;
	declare value: string;

	#internals = this.attachInternals();
	#initialChecked = false;

	constructor() {
		super();
		this.checked = false;
		this.disabled = false;
		this.value = 'on';
	}

	connectedCallback() {
		super.connectedCallback();
		this.#initialChecked = this.checked;
	}

	formResetCallback() {
		this.checked = this.#initialChecked;
	}

	protected updated() {
		this.#internals.setFormValue(this.checked ? this.value : null);
	}

	render() {
		const track = this.checked ? 'bg-strk-brand border-strk-brand' : 'bg-white border-strk-muted';
		const thumb = this.checked ? 'translate-x-5 bg-white' : 'translate-x-0.5 bg-strk-muted';
		return html`
			<button
				type="button"
				role="switch"
				part="button"
				aria-checked=${this.checked ? 'true' : 'false'}
				?disabled=${this.disabled}
				@click=${this.#toggle}
				class="inline-flex cursor-pointer items-center gap-3 rounded text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-strk-brand disabled:cursor-not-allowed disabled:opacity-50"
			>
				<span part="track" class="inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${track}">
					<span part="thumb" class="size-5 rounded-full shadow transition-transform ${thumb}"></span>
				</span>
				<slot></slot>
			</button>
		`;
	}

	#toggle() {
		this.checked = !this.checked;
		this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
		this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
	}
}

customElements.define('strk-switch', StarterSwitch);
