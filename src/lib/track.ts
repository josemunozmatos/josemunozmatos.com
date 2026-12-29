// Counts something in Umami. For clicks on a link or button, data-umami-event in the HTML is enough;
// this is for the rest, like reading or swiping. Does nothing where Umami doesn't load (previews, blockers).
type Umami = { track: (event: string, data?: Record<string, string>) => void };

export function track(event: string, data?: Record<string, string>) {
  (window as Window & { umami?: Umami }).umami?.track(event, data);
}
