// PROFILE-V01: resolution-independent metalwork. The invariant corners remain
// intact while only the plain rails scale to the responsive panel dimensions.
export function Metal({kind='panel'}:{kind?:'panel'|'tile'|'tab'|'active'}){
 return <span aria-hidden="true" className="profileMetal" data-frame={kind}/>
}
