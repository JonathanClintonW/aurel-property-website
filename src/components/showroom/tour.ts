export const tourRequest = { pending: false };

export function requestGuidedTour() {
  tourRequest.pending = true;
}
