// Campus elevations in metres above the southern entrance. Building
// geometry stays in local coordinates until frame() creates a member.
export const teachingLevel=6.36
export const northCourtLevel=5.25
// The A and B wings, the covered path and the clock tower stand on
// the same terrace as the teaching buildings, including the rear courts.
export const administrationLevel=teachingLevel
export const plotBase=id=>id===40||id===41||id===72?administrationLevel:
    (id>=13&&id<=33)||id===101?teachingLevel:0
