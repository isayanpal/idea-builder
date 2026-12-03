/** What a viewer exposes so the outline can drive it. */
export interface ViewerHandle {
  /** Scroll the heading at this h1-h4 position into view. */
  scrollToHeading(index: number): void;
}
