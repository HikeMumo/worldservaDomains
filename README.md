# WORLDSERVA Domains

WORLDSERVA Domains is a domain-name storefront for individuals, creators and businesses looking for an online identity.

## Public website

- `index.html` is the domain-focused public storefront.
- `assets/worldserva-mark.svg` is the WORLDSERVA brand mark.
- The homepage introduces domain extensions, explains the registration journey and provides a domain-name input experience.
- The domain search currently validates the format of a name only. It does **not** query a registrar, confirm availability, reserve a name, accept payment or complete registration.

## Registrar integration required before selling domains

Live domain sales require an active reseller/registrar account and production credentials. The integration must be implemented server-side; registrar secrets must never be exposed in browser JavaScript.

Before enabling live search or checkout:

1. Activate the chosen registrar/reseller account (for example, OpenSRS or CentralNic).
2. Configure encrypted server-side credentials in the hosting environment.
3. Implement registrar-backed availability and pricing checks, including registration term, renewal price, premium-domain pricing and supported TLD rules.
4. Implement secure order creation and payment confirmation with an authorised payment provider.
5. Register domains only after confirmed payment and registrar success; persist registrar order IDs and domain ownership data.
6. Add renewal, transfer, DNS and contact-management workflows, with appropriate authentication, audit logs and customer support.
7. Test sandbox and production flows, error handling, refunds/failed orders, and applicable consumer, privacy and domain-registration requirements.

Never display a domain as available or registered unless the registrar has confirmed that exact state.

## Existing application code

This repository previously contained a broader WORLDSERVA services marketplace and legacy trading prototype. Those code paths are not part of the domain storefront homepage and are not a production domain-registration system. They must not be advertised as domain-registration functionality.

## Deployment

Deploy the repository root as a static site (or configure the existing host to serve `index.html`). If the current Render service is configured to start the legacy Node backend, its start command and service type must be changed or a separate static-site service created before this storefront is served there.

## Security

Do not commit API keys, passwords, access tokens, service-role keys or registrar credentials. Keep privileged credentials server-side and use encrypted environment settings.
