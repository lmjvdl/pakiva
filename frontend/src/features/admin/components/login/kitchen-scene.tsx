/** A kitchen wall drawn in line: hood and cooker, fridge and washing machine on one floor. The lamp comes on while someone is signing in. */
export function KitchenScene() {
  return (
    <svg viewBox="0 0 560 420" aria-hidden className="h-full w-full fill-none stroke-primary-fg [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:3]">
      <path d="M130 118 40 384h180Z" className="fill-on-scrim stroke-none opacity-0 transition-opacity duration-300 ease-out group-focus-within/login:opacity-35 motion-reduce:transition-none" />
      <path d="M130 0v72M98 118c0-26 14-46 32-46s32 20 32 46Z" />
      <path d="M0 384h560" />
      <g>
        <path d="M66 266h128v118H66ZM54 266h152M78 290h104v66H78ZM92 304h76" />
        <circle cx="130" cy="323" r="14" />
        <path d="M100 252h24M136 252h24" />
      </g>
      <g>
        <path d="M250 132a12 12 0 0 1 12-12h106a12 12 0 0 1 12 12v252H250ZM250 226h130M268 170v36M268 246v52" />
        <path d="M322 152h36v30h-36Z" />
      </g>
      <g>
        <path d="M416 248a8 8 0 0 1 8-8h104a8 8 0 0 1 8 8v136H416ZM416 272h120M432 256h28" />
        <circle cx="514" cy="256" r="4" />
        <circle cx="476" cy="328" r="38" />
        <circle cx="476" cy="328" r="26" />
        <path d="M454 334c8-8 14-8 22 0s14 8 22 0" />
      </g>
      <path d="M410 176h132M428 176v-34h22v34M462 176v-24M474 176v-24M486 176v-24M508 176c-10-14-10-28 0-40 10 12 10 26 0 40Z" />
    </svg>
  );
}
