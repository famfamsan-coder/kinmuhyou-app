import type { Employee } from "@/types";

/**
 * 職員マスタ 初期データ
 *
 * order は勤務表の固定表示順
 * 正職員（fullTime）→ パート（partTime）の順
 * 管理栄養士は isDietitian: true で区別
 */
export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: "emp-01",
    order: 1,
    name: "森田",
    employeeType: "fullTime",
    isDietitian: false,
  },
  {
    id: "emp-02",
    order: 2,
    name: "大和田",
    employeeType: "fullTime",
    isDietitian: true,   // 管理栄養士
  },
  {
    id: "emp-03",
    order: 3,
    name: "坂本",
    employeeType: "fullTime",
    isDietitian: false,
  },
  {
    id: "emp-04",
    order: 4,
    name: "松沢",
    employeeType: "fullTime",
    isDietitian: false,
  },
  {
    id: "emp-05",
    order: 5,
    name: "三上",
    employeeType: "fullTime",
    isDietitian: false,
  },
  {
    id: "emp-06",
    order: 6,
    name: "中村",
    employeeType: "fullTime",
    isDietitian: false,
  },
  {
    id: "emp-07",
    order: 7,
    name: "桑野",
    employeeType: "partTime",
    isDietitian: false,
  },
  {
    id: "emp-08",
    order: 8,
    name: "津川",
    employeeType: "partTime",
    isDietitian: false,
  },
  {
    id: "emp-09",
    order: 9,
    name: "吉田",
    employeeType: "partTime",
    isDietitian: false,
  },
] as const;

/** ID → Employee のマップ（O(1) 参照用） */
export const EMPLOYEE_MAP: Readonly<Record<string, Employee>> =
  Object.fromEntries(INITIAL_EMPLOYEES.map((e) => [e.id, e]));
