/* One continuous timeline for the film, dissolve and readable lettering. */
const CenturyFilmTiming = Object.freeze({
  clamp: value => Math.max(0, Math.min(1, value)),
  videoShare: hasEnding => hasEnding ? 0.78 : 1,
  video(story, hasEnding) { return this.clamp(story / this.videoShare(hasEnding)); },
  ending(story) { return this.clamp((story - 0.74) / 0.16); },
  tailDuration(duration) { return Math.max(.01, duration) * 1000 * (1 - this.videoShare(true)) / this.videoShare(true); },
  tail(story, elapsed, duration) { return this.clamp(story + elapsed / this.tailDuration(duration) * (1 - this.videoShare(true))); },
  advance(fraction, initialSlope) {
    const t = this.clamp(fraction), slope = Math.max(0, Math.min(3, initialSlope));
    return t*t*(3-2*t) + slope*t*(1-t)*(1-t);
  },
  fromScroll(progress, house) { return this.clamp(house ? (progress - 0.06) / 0.86 : progress); },
  toScroll(story, house) { return house ? 0.06 + this.clamp(story) * 0.86 : this.clamp(story); }
});
