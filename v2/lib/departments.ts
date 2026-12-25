export interface Department { value: string; name: string; degree: string }

/**
 * Every programme UIU lists on uiu.ac.bd/academics/schools-institutes, by school.
 * `value` is what is stored on a profile, so an existing one must never be changed.
 */
export const SCHOOLS: { name: string; departments: Department[] }[] = [
  { name: "School of Science & Engineering", departments: [
    { value: "CSE", name: "Computer Science & Engineering", degree: "B.Sc." },
    { value: "BSDS", name: "Data Science", degree: "B.Sc." },
    { value: "EEE", name: "Electrical & Electronic Engineering", degree: "B.Sc." },
    { value: "CE", name: "Civil Engineering", degree: "B.Sc." },
    { value: "MSCSE", name: "Computer Science & Engineering", degree: "M.Sc." },
  ] },
  { name: "School of Business & Economics", departments: [
    { value: "BBA", name: "Business Administration", degree: "BBA" },
    { value: "BBA in AIS", name: "Accounting & Information Systems", degree: "BBA" },
    { value: "BS in Economics", name: "Economics", degree: "B.Sc." },
    { value: "MBA", name: "Business Administration", degree: "MBA" },
    { value: "EMBA", name: "Executive Business Administration", degree: "EMBA" },
    { value: "MS in Economics", name: "Economics", degree: "M.Sc." },
  ] },
  { name: "School of Humanities & Social Sciences", departments: [
    { value: "BSSEDS", name: "Environment & Development Studies", degree: "BSS" },
    { value: "MSJ", name: "Media Studies & Journalism", degree: "BSS" },
    { value: "BA in English", name: "English", degree: "BA" },
    { value: "MDS", name: "Development Studies", degree: "Master" },
  ] },
  { name: "School of Life Sciences", departments: [
    { value: "B. Pharm.", name: "Pharmacy", degree: "B. Pharm." },
    { value: "BSBGE", name: "Biotechnology & Genetic Engineering", degree: "B.Sc." },
  ] },
];

export const DEPARTMENTS = SCHOOLS.flatMap((s) => s.departments);
