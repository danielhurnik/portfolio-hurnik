const enumOf = <Name extends string>(...names: Name[]) =>
  Object.fromEntries(names.map((name) => [name, name])) as { [Key in Name]: Key };

export const JobSource = enumOf(
  "STARTUPJOBS", "JOBSTACK", "COCUMA", "SKILLETO", "NOFLUFFJOBS", "JOBSCZ", "JOOBLE", "GLASSDOOR", "ATS", "WEB",
);
export const ApplicationStatus = enumOf(
  "PENDING", "APPLIED", "REJECTED", "INTERVIEW", "OFFER", "FAILED", "APPLYING", "NEEDS_MANUAL", "WAITING_FOR_USER",
);
