export type UserRole = 'student' | 'admin';

export type SeatState = 'available' | 'occupied' | 'out_of_use';

export const BOOTSTRAPPED_ADMIN_EMAIL = '251-35-261@diu.edu.bd';

export const BUILDING_OPTIONS = ['AB1', 'AB2', 'AB3', 'AB4', 'KT', 'Annex', 'Direct'] as const;
export type BuildingCode = (typeof BUILDING_OPTIONS)[number];

export const DIU_DEPARTMENTS = ['CSE', 'EEE', 'SWE', 'NFE', 'BBA'] as const;
export type DiuDepartment = (typeof DIU_DEPARTMENTS)[number];

export const EXAM_SLOTS = ['A', 'B', 'C', 'D'] as const;
export type ExamSlot = (typeof EXAM_SLOTS)[number];

export interface CampusRoomCatalogItem {
  id: string;
  name: string;
  department: DiuDepartment;
  category: 'DS Lab' | 'Robotics Lab' | 'CS Lab' | 'Lab Room' | 'Classroom';
  rows: number;
  columns: number;
}

export type SweRoomCatalogItem = CampusRoomCatalogItem;

export const SWE_DEPARTMENT_ROOMS: CampusRoomCatalogItem[] = [
  { id: 'swe_601', name: '601', department: 'SWE', category: 'DS Lab', rows: 5, columns: 6 },
  { id: 'swe_610', name: '610', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_613', name: '613', department: 'SWE', category: 'Robotics Lab', rows: 5, columns: 6 },
  { id: 'swe_614', name: '614', department: 'SWE', category: 'CS Lab', rows: 5, columns: 6 },
  { id: 'swe_616', name: '616', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_710', name: '710', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_711a', name: '711A', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_711b', name: '711B', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_903', name: '903', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_ab3_104', name: 'AB3-104', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_ab3_106', name: 'AB3-106', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_ab3_107', name: 'AB3-107', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_annex_409_lab', name: 'Annex - 409 (LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_annex_410_lab', name: 'Annex - 410 (LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_005_com_lab', name: 'G1-005 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_007_com_lab', name: 'G1-007 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_008_com_lab', name: 'G1-008 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_009_com_lab', name: 'G1-009 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_010_com_lab', name: 'G1-010 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_012_com_lab', name: 'G1-012 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_013_com_lab', name: 'G1-013 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_014_com_lab', name: 'G1-014 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_016_com_lab', name: 'G1-016 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_017_com_lab', name: 'G1-017 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_018_com_lab', name: 'G1-018 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_020_com_lab', name: 'G1-020 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_021_com_lab', name: 'G1-021 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_g1_022_com_lab', name: 'G1-022 (COM LAB)', department: 'SWE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'swe_1509', name: '1509', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_604', name: '604', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_609_itm', name: '609-ITM', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_611', name: '611', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_612', name: '612', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_701a', name: '701A', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_701b', name: '701B', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_712a', name: '712A', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_712b', name: '712B', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_713', name: '713', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_802', name: '802', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_811', name: '811', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_812', name: '812', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_813a', name: '813A', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_913', name: '913', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_914', name: '914', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_916', name: '916', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_annex_106', name: 'Annex - 106', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_annex_107', name: 'Annex - 107', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_annex_108', name: 'Annex - 108', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_annex_308', name: 'Annex - 308', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'swe_annex_309', name: 'Annex - 309', department: 'SWE', category: 'Classroom', rows: 5, columns: 6 },
];

export const CSE_DEPARTMENT_ROOMS: CampusRoomCatalogItem[] = [
  { id: 'cse_g1_001_com_lab', name: 'G1-001 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_002_com_lab', name: 'G1-002 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_003_com_lab', name: 'G1-003 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_004_com_lab', name: 'G1-004 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_005_com_lab', name: 'G1-005 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_006_com_lab', name: 'G1-006 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_007_com_lab', name: 'G1-007 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_008_com_lab', name: 'G1-008 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_009_com_lab', name: 'G1-009 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_010_com_lab', name: 'G1-010 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_011_com_lab', name: 'G1-011 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_012_com_lab', name: 'G1-012 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_013_com_lab', name: 'G1-013 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_014_com_lab', name: 'G1-014 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_016_com_lab', name: 'G1-016 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_017_com_lab', name: 'G1-017 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_018_com_lab', name: 'G1-018 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_020_com_lab', name: 'G1-020 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_021_com_lab', name: 'G1-021 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_022_com_lab', name: 'G1-022 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_g1_026', name: 'G1-026', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_g1_027', name: 'G1-027', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_iot_kt_502', name: 'IOT LAB- KT-502', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_501a_lab', name: 'KT-501(A) (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_501b_lab', name: 'KT-501(B) (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_503_lab', name: 'KT-503 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_504_lab', name: 'KT-504 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_510_lab', name: 'KT-510 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_513_lab', name: 'KT-513 (COM LAB)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_804_phy_lab', name: 'KT-804 (Physics Lab)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_809_ec_lab', name: 'KT-809 (EC & DE Lab)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_810_ec_lab', name: 'KT-810 (EC & BE Lab)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_815_phy_lab', name: 'KT-815 (Physics Lab)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_816_phy_lab', name: 'KT-816 (Physics Lab)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_sh_103_lab', name: 'SH-103 (EC & BE Lab)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_sh_105_lab', name: 'SH-105 (EC & BE Lab)', department: 'CSE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'cse_kt_201', name: 'KT-201', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_208', name: 'KT-208', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_216', name: 'KT-216', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_217', name: 'KT-217', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_218', name: 'KT-218', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_219', name: 'KT-219', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_220', name: 'KT-220', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_221', name: 'KT-221', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_222', name: 'KT-222', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_223', name: 'KT-223', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_224', name: 'KT-224', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_303', name: 'KT-303', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_304', name: 'KT-304', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_305', name: 'KT-305', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_306', name: 'KT-306', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_307', name: 'KT-307', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_318a', name: 'KT-318(A)', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_318b', name: 'KT-318(B)', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_320', name: 'KT-320', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_514', name: 'KT-514', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_515', name: 'KT-515', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_516', name: 'KT-516', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_517a', name: 'KT-517(A)', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_kt_518', name: 'KT-518', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_101', name: 'ANX1-101', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_102', name: 'ANX1-102', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_103', name: 'ANX1-103', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_annex_201', name: 'Annex-201', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_annex_202', name: 'ANNEX-202', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_203', name: 'ANX1-203', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_204', name: 'ANX1-204', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_207', name: 'ANX1-207', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_208', name: 'ANX1-208', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_209', name: 'ANX1-209', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_210', name: 'ANX1-210', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_302', name: 'ANX1-302', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_307', name: 'ANX1-307', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_401', name: 'ANX1-401', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'cse_anx1_403', name: 'ANX1-403', department: 'CSE', category: 'Classroom', rows: 5, columns: 6 },
];

export const EEE_DEPARTMENT_ROOMS: CampusRoomCatalogItem[] = [
  { id: 'eee_civil_303_chem', name: 'Civil-A (303) Chemistry Lab', department: 'EEE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'eee_civil_3f_phy', name: 'Civil-A (3rd Floor) Physics Lab', department: 'EEE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'eee_101', name: 'EEE-101', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_102', name: 'EEE-102', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_103', name: 'EEE-103', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_104', name: 'EEE-104', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_105', name: 'EEE-105', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_106', name: 'EEE-106', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_107', name: 'EEE-107', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_108', name: 'EEE-108', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_201', name: 'EEE-201', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_202', name: 'EEE-202', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_203', name: 'EEE-203', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_204', name: 'EEE-204', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_205', name: 'EEE-205', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_301', name: 'EEE-301', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_302', name: 'EEE-302', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_303', name: 'EEE-303', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_304', name: 'EEE-304', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_305', name: 'EEE-305', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_306', name: 'EEE-306', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_401', name: 'EEE-401', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_402', name: 'EEE-402', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_403', name: 'EEE-403', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_404', name: 'EEE-404', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_405', name: 'EEE-405', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_406', name: 'EEE-406', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'eee_500', name: 'EEE-500', department: 'EEE', category: 'Classroom', rows: 5, columns: 6 },
];

export const NFE_DEPARTMENT_ROOMS: CampusRoomCatalogItem[] = [
  { id: 'nfe_ab2_301', name: 'AB2-301', department: 'NFE', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'nfe_ab_101', name: 'AB-101', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_202', name: 'AB1-202', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_203', name: 'AB1-203', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_204', name: 'AB1-204', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_206', name: 'AB1-206', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_303', name: 'AB1-303', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_304', name: 'AB1-304', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_306', name: 'AB1-306', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_309', name: 'AB1-309', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_501', name: 'AB1-501', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_502', name: 'AB1-502', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_503', name: 'AB1-503', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_504', name: 'AB1-504', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_505', name: 'AB1-505', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab1_506', name: 'AB1-506', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab2_102', name: 'AB2-102', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab2_203', name: 'AB2-203', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab2_302', name: 'AB2-302', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab2_303', name: 'AB2-303', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab3_110', name: 'AB3-110', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab3_114', name: 'AB3-114', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab3_115', name: 'AB3-115', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab3_208', name: 'AB3-208', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_ab3_211', name: 'AB3-211', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'nfe_gym_407', name: 'Gym-407', department: 'NFE', category: 'Classroom', rows: 5, columns: 6 },
];

export const BBA_DEPARTMENT_ROOMS: CampusRoomCatalogItem[] = [
  { id: 'bba_kt_1111_lab', name: 'KT-1111(LAB)', department: 'BBA', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'bba_kt_1116_lab', name: 'KT-1116(LAB)', department: 'BBA', category: 'Lab Room', rows: 5, columns: 6 },
  { id: 'bba_annex_301', name: 'ANNEX-301', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_annex_304', name: 'ANNEX-304', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1101a', name: 'KT-1101(A)', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1101b', name: 'KT-1101 (B)', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1102', name: 'KT-1102', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1103', name: 'KT-1103', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1104', name: 'KT-1104', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1110', name: 'KT-1110', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1117', name: 'KT-1117', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1118a', name: 'KT-1118(A)', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1118b', name: 'KT-1118(B)', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1401', name: 'KT-1401', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1501', name: 'KT-1501', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1506', name: 'KT-1506', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
  { id: 'bba_kt_1507', name: 'KT-1507', department: 'BBA', category: 'Classroom', rows: 5, columns: 6 },
];

export const DIU_ROOMS_BY_DEPARTMENT: Record<DiuDepartment, CampusRoomCatalogItem[]> = {
  SWE: SWE_DEPARTMENT_ROOMS,
  CSE: CSE_DEPARTMENT_ROOMS,
  EEE: EEE_DEPARTMENT_ROOMS,
  NFE: NFE_DEPARTMENT_ROOMS,
  BBA: BBA_DEPARTMENT_ROOMS,
};

export const DIU_ALL_DEPARTMENT_ROOMS: CampusRoomCatalogItem[] = DIU_DEPARTMENTS.flatMap(
  (dept) => DIU_ROOMS_BY_DEPARTMENT[dept]
);

export const DIU_UNIQUE_CAMPUS_ROOMS: CampusRoomCatalogItem[] = (() => {
  const seen = new Set<string>();
  const list: CampusRoomCatalogItem[] = [];
  for (const room of DIU_ALL_DEPARTMENT_ROOMS) {
    const norm = room.name.trim().toLowerCase();
    if (seen.has(norm)) continue;
    seen.add(norm);
    list.push(room);
  }
  return list;
})();

export function getRoomDepartmentsByName(roomName: string): DiuDepartment[] {
  const norm = roomName.trim().toLowerCase();
  const depts: DiuDepartment[] = [];
  for (const dept of DIU_DEPARTMENTS) {
    if (DIU_ROOMS_BY_DEPARTMENT[dept].some((r) => r.name.trim().toLowerCase() === norm)) {
      depts.push(dept);
    }
  }
  return depts;
}

export const ALL_BATCHES: string[] = Array.from({ length: 99 }, (_, i) => String(i + 1));

export const ALL_SECTIONS: string[] = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i)
);

// Official DIU Curriculum Courses for CSE, EEE, SWE, NFE, and BBA (daffodilvarsity.edu.bd)
export const DIU_COURSES_BY_DEPARTMENT: Record<DiuDepartment, string[]> = {
  CSE: [
    'ENG 101 - Basic Functional English & English Spoken',
    'ENG 102 - Writing & Comprehension',
    'MAT 101 - Mathematics I (Differential & Integral Calculus)',
    'MAT 102 - Mathematics II (Linear Algebra & Complex Variables)',
    'MAT 211 - Engineering Mathematics',
    'PHY 101 - Physics I',
    'PHY 102 - Physics II',
    'PHY 103 - Physics II Lab',
    'CHE 101 - Chemistry',
    'STA 101 - Statistics & Probability',
    'BNS 101 - Bangladesh Studies',
    'AOL 101 - Art of Living',
    'ECO 101 - Economics',
    'CSE 112 - Computer Fundamentals',
    'CSE 113 - Programming & Problem Solving',
    'CSE 114 - Programming & Problem Solving Lab',
    'CSE 115 - Biology & Chemistry for Computation',
    'CSE 121 - Electrical Circuits',
    'CSE 122 - Electrical Circuits Lab',
    'CSE 123 - Data Structure',
    'CSE 124 - Data Structure Lab',
    'CSE 212 - Discrete Mathematics',
    'CSE 213 - Algorithms',
    'CSE 214 - Algorithms Lab',
    'CSE 215 - Electronic Devices & Circuits',
    'CSE 216 - Electronic Devices & Circuits Lab',
    'CSE 221 - Object Oriented Programming',
    'CSE 222 - Object Oriented Programming Lab',
    'CSE 223 - Digital Logic Design',
    'CSE 224 - Digital Logic Design Lab',
    'CSE 225 - Data Communication',
    'CSE 226 - Numerical Methods',
    'CSE 227 - Systems Analysis & Design',
    'CSE 228 - Theory of Computation',
    'CSE 311 - Database Management System',
    'CSE 312 - Database Management System Lab',
    'CSE 313 - Compiler Design',
    'CSE 314 - Compiler Design Lab',
    'CSE 315 - Software Engineering',
    'CSE 316 - Artificial Intelligence',
    'CSE 317 - Microprocessor & Microcontrollers',
    'CSE 318 - Microprocessor & Microcontrollers Lab',
    'CSE 321 - Computer Architecture',
    'CSE 323 - Operating Systems',
    'CSE 324 - Operating Systems Lab',
    'CSE 325 - Computer Networks',
    'CSE 326 - Computer Networks Lab',
    'CSE 333 - Software Engineering & Design',
    'CSE 411 - Computer Graphics',
    'CSE 412 - Computer Graphics Lab',
    'CSE 413 - Simulation & Modeling',
    'CSE 415 - Machine Learning',
    'CSE 417 - Data Mining & Big Data',
    'CSE 421 - Information Security & Cryptography',
    'CSE 422 - Web Engineering',
    'CSE 423 - Cloud Computing',
    'CSE 425 - Natural Language Processing',
    'CSE 427 - Digital Image Processing',
    'CSE 498 - Industrial Training',
    'CSE 499 - Capstone Project / Thesis',
  ],
  EEE: [
    'EEE 111 - Electrical Circuits I',
    'EEE 112 - Electrical Circuits I Lab',
    'EEE 121 - Electrical Circuits II',
    'EEE 122 - Electrical Circuits II Lab',
    'EEE 124 - Circuit Simulation Lab',
    'EEE 211 - Electronic Devices & Circuits I',
    'EEE 212 - Electronic Devices & Circuits I Lab',
    'EEE 213 - Energy Conversion I',
    'EEE 214 - Energy Conversion I Lab',
    'EEE 221 - Electronic Devices & Circuits II',
    'EEE 222 - Electronic Devices & Circuits II Lab',
    'EEE 223 - Digital Logic Design',
    'EEE 224 - Digital Logic Design Lab',
    'EEE 225 - Energy Conversion II',
    'EEE 226 - Energy Conversion II Lab',
    'EEE 227 - Transmission & Distribution of Electrical Power',
    'EEE 311 - Microprocessor & Interfacing',
    'EEE 312 - Microprocessor & Interfacing Lab',
    'EEE 313 - Continuous Signals & Linear Systems',
    'EEE 315 - Power System Analysis',
    'EEE 316 - Power System Analysis Lab',
    'EEE 317 - Electromagnetic Fields & Waves',
    'EEE 320 - Engineering Drawing & Services Design Lab',
    'EEE 321 - Communication Engineering I',
    'EEE 322 - Communication Engineering I Lab',
    'EEE 323 - Communication Engineering II',
    'EEE 325 - Control System Engineering',
    'EEE 326 - Control System Engineering Lab',
    'EEE 327 - Digital Signal Processing',
    'EEE 328 - Digital Signal Processing Lab',
    'EEE 411 - Power Electronics',
    'EEE 412 - Power Electronics Lab',
    'EEE 413 - VLSI Circuits & Design',
    'EEE 414 - VLSI Circuits Lab',
    'EEE 415 - High Voltage Engineering',
    'EEE 417 - Switchgear & Protection',
    'EEE 419 - Power Plant Engineering',
    'EEE 421 - Renewable Energy Systems',
    'EEE 423 - Embedded Systems & IoT',
    'EEE 425 - Optoelectronics & Photonics',
    'EEE 427 - Biomedical Instrumentation',
    'EEE 499 - Capstone Project / Thesis',
    'MAT 111 - Differential & Integral Calculus (EEE)',
    'MAT 121 - Linear Algebra & Complex Variables (EEE)',
    'MAT 211 - Differential Equations & Vector Analysis (EEE)',
    'PHY 111 - Engineering Physics (EEE)',
    'CHE 111 - Engineering Chemistry (EEE)',
    'ME 201 - Basic Mechanical Engineering',
    'CSE 101 - Computer Programming for EEE',
  ],
  SWE: [
    'SE 111 - Computer Fundamentals',
    'SE 112 - Computer Fundamentals Lab',
    'SE 113 - Introduction to Software Engineering',
    'SE 121 - Structured Programming',
    'SE 122 - Structured Programming Lab',
    'SE 123 - Discrete Mathematics',
    'SE 131 - Data Structure',
    'SE 132 - Data Structure Lab',
    'SE 133 - Software Development Capstone Project',
    'SE 211 - Object Oriented Concepts',
    'SE 212 - Software Requirement Specifications & Analysis',
    'SE 213 - Digital Electronics & Logic Design',
    'SE 214 - Algorithm Design & Analysis',
    'SE 215 - Algorithm Design & Analysis Lab',
    'SE 221 - Object Oriented Design',
    'SE 222 - Computer Architecture',
    'SE 223 - Database Systems',
    'SE 224 - Database Systems Lab',
    'SE 225 - Data Communication & Networking',
    'SE 231 - System Analysis & Design',
    'SE 232 - Desktop & Web Programming',
    'SE 233 - Operating Systems & System Programming',
    'SE 234 - Theory of Computing',
    'SE 311 - Design Patterns',
    'SE 312 - Software Quality Assurance & Testing',
    'SE 313 - Software Architecture & Design',
    'SE 321 - Software Engineering Web Application',
    'SE 322 - Software Engineering Web Application Lab',
    'SE 323 - Human Computer Interaction',
    'SE 324 - Mobile Application Development',
    'SE 331 - Software Engineering Professional Ethics',
    'SE 332 - Information System Security',
    'SE 333 - Artificial Intelligence',
    'SE 411 - Software Project Management & Documentation',
    'SE 412 - Software Maintenance & Evolution',
    'SE 413 - Enterprise Software Development',
    'SE 414 - Introduction to Data Science',
    'SE 415 - Machine Learning Engineering',
    'SE 416 - Big Data Analytics',
    'SE 417 - Cryptography & Network Security',
    'SE 418 - Ethical Hacking & Cyber Defense',
    'SE 419 - Robotics & Embedded Systems',
    'SE 421 - Industrial Attachment / Internship',
    'SE 422 - Final Year Thesis / Project',
    'ENG 101 - Communicative English (SWE)',
    'MAT 101 - Mathematics for Computing I (SWE)',
    'MAT 102 - Mathematics for Computing II (SWE)',
    'STA 101 - Statistics for Software Engineering',
  ],
  NFE: [
    'NFE 111 - Introduction to Food Science & Technology',
    'NFE 112 - Physical, Inorganic & Analytical Chemistry',
    'NFE 113 - Physical & Analytical Chemistry Lab',
    'NFE 121 - Organic Chemistry',
    'NFE 122 - Organic Chemistry Lab',
    'NFE 123 - Mathematics & Computer Fundamentals for Food Science',
    'NFE 131 - Unit Operations in Food Industries I',
    'NFE 132 - Unit Operations in Food Industries Lab',
    'NFE 211 - Nutritional Biochemistry',
    'NFE 212 - Nutritional Biochemistry Lab',
    'NFE 213 - Human Physiology',
    'NFE 214 - Food Chemistry',
    'NFE 215 - Food Chemistry Lab',
    'NFE 221 - Food Microbiology',
    'NFE 222 - Food Microbiology Lab',
    'NFE 223 - Human Nutrition',
    'NFE 224 - Dietetics & Clinical Nutrition',
    'NFE 225 - Engineering Properties of Food Materials',
    'NFE 231 - Unit Operations in Food Industries II',
    'NFE 233 - Principles of Food Processing & Preservation',
    'NFE 311 - Nutrition in Health & Disease',
    'NFE 312 - Nutrition in Health & Disease Lab',
    'NFE 313 - Fruits & Vegetable Technology',
    'NFE 314 - Dairy Science & Engineering',
    'NFE 315 - Water & Beverage Technology',
    'NFE 317 - Methods for Nutritional Status Assessment',
    'NFE 321 - Baking & Confectionery Technology',
    'NFE 323 - Meat, Fish & Poultry Technology',
    'NFE 325 - Food Packaging Engineering',
    'NFE 327 - Engineering Properties & Principle of Food Machineries',
    'NFE 329 - Nutrition Planning & Social Nutrition',
    'NFE 331 - Instrumental Methods of Food Analysis',
    'NFE 332 - Instrumental Food Analysis Lab',
    'NFE 411 - Environmental Food Technology',
    'NFE 413 - Quality Control & Food Safety Management',
    'NFE 415 - Food Plant Design & Layout',
    'NFE 417 - Management & Marketing in Food Business',
    'NFE 419 - Ethics in Food Processing & Food Laws',
    'NFE 421 - Industrial Attachment / Internship',
    'NFE 422 - Research Project / Thesis',
  ],
  BBA: [
    'BUS 101 - Introduction to Business',
    'BUS 112 - Business Communication & Report Writing',
    'BUS 211 - Business Research Methodology',
    'BUS 311 - International Business',
    'BUS 411 - Strategic Management',
    'ECO 101 - Microeconomics',
    'ECO 102 - Macroeconomics',
    'STA 101 - Business Mathematics',
    'STA 201 - Business Statistics & Decision Making',
    'LAW 201 - Business Law & Legal Environment',
    'MIS 201 - Management Information Systems',
    'ACC 101 - Principles of Accounting',
    'ACC 115 - Financial Accounting',
    'ACC 211 - Managerial & Cost Accounting',
    'ACC 311 - Intermediate Accounting',
    'ACC 325 - Accounting Information Systems',
    'ACC 411 - Auditing & Assurance',
    'ACC 415 - Taxation & Corporate Laws',
    'ACC 417 - Financial Reporting & Analysis',
    'FIN 201 - Principles of Finance',
    'FIN 211 - Financial Management',
    'FIN 311 - Corporate Finance',
    'FIN 315 - Banking & Insurance Management',
    'FIN 321 - Financial Markets & Institutions',
    'FIN 411 - Investment & Portfolio Management',
    'FIN 415 - International Financial Management',
    'FIN 421 - Financial Derivatives & Risk Management',
    'MGT 101 - Principles of Management',
    'MGT 216 - Organizational Behavior',
    'MGT 225 - Human Resource Management',
    'MGT 313 - Operations Management',
    'MGT 315 - Supply Chain Management',
    'MGT 325 - Strategic Human Resource Management',
    'MGT 326 - Compensation Management',
    'MGT 411 - Human Resource Planning',
    'MGT 412 - Negotiation & Conflict Management',
    'MGT 413 - Training & Development',
    'ENT 301 - Entrepreneurship Development',
    'MKT 201 - Principles of Marketing',
    'MKT 222 - Marketing Management',
    'MKT 311 - Consumer Behavior',
    'MKT 315 - Integrated Marketing Communication',
    'MKT 321 - Digital Marketing & E-Commerce',
    'MKT 411 - Brand Management',
    'MKT 415 - Marketing Research',
    'BBA 499 - Internship & Project Defense',
  ],
};

export const DIU_ALL_COURSES: string[] = DIU_DEPARTMENTS.flatMap(
  (dept) => DIU_COURSES_BY_DEPARTMENT[dept]
);

export const DIU_DEFAULT_COURSES: string[] = DIU_ALL_COURSES;

const BUILTIN_COURSE_DEPT_MAP: Map<string, DiuDepartment[]> = (() => {
  const map = new Map<string, DiuDepartment[]>();
  for (const dept of DIU_DEPARTMENTS) {
    for (const course of DIU_COURSES_BY_DEPARTMENT[dept]) {
      const existing = map.get(course) || [];
      existing.push(dept);
      map.set(course, existing);
    }
  }
  return map;
})();

export function inferCourseDepartments(course: string): DiuDepartment[] {
  const trimmed = course.trim();
  if (!trimmed) return [...DIU_DEPARTMENTS];

  const explicitTag = /^\[(CSE|EEE|SWE|NFE|BBA)\]/i.exec(trimmed);
  if (explicitTag) {
    return [explicitTag[1].toUpperCase() as DiuDepartment];
  }

  const exact = BUILTIN_COURSE_DEPT_MAP.get(trimmed);
  if (exact && exact.length > 0) {
    return exact;
  }

  if (/^(SE|SWE)[\s\-0-9]/i.test(trimmed)) return ['SWE'];
  if (/^CSE[\s\-0-9]/i.test(trimmed)) return ['CSE'];
  if (/^(EEE|ME|0713-|0714-)[\s\-0-9]?/i.test(trimmed)) return ['EEE'];
  if (/^(NFE|0711-|0721-|0511-|0512-)[\s\-0-9]?/i.test(trimmed)) return ['NFE'];
  if (
    /^(BBA|BUS|ACC|ACT|FIN|MGT|MKT|HRM|SCM|MIS|ENT|ECO|LAW|0411-|0412-|0413-|0414-|0311-|0421-|0542-)[\s\-0-9]?/i.test(
      trimmed
    )
  ) {
    return ['BBA'];
  }

  return [...DIU_DEPARTMENTS];
}

export function getEffectiveDepartmentList(catalogDepts?: string[]): string[] {
  if (!catalogDepts || catalogDepts.length === 0) {
    return [...DIU_DEPARTMENTS];
  }
  const hasLegacySeed =
    catalogDepts.includes('CIS') ||
    catalogDepts.includes('ISLM') ||
    catalogDepts.includes('PESS');
  if (hasLegacySeed) {
    return [...DIU_DEPARTMENTS];
  }
  return Array.from(new Set([...DIU_DEPARTMENTS, ...catalogDepts]));
}

export function getEffectiveBatchList(catalogBatches?: string[]): string[] {
  const merged = new Set([...ALL_BATCHES, ...(catalogBatches || [])]);
  return Array.from(merged).sort((a, b) => {
    const na = Number(a);
    const nb = Number(b);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
    return a.localeCompare(b);
  });
}

export function getEffectiveSectionList(catalogSections?: string[]): string[] {
  return Array.from(new Set([...ALL_SECTIONS, ...(catalogSections || [])]));
}

export function getCoursesForDepartment(
  department: string,
  catalogCourses?: string[]
): string[] {
  const normalizedDept = department.trim().toUpperCase() as DiuDepartment;
  const hasFullSyncedCatalog = Boolean(catalogCourses && catalogCourses.length >= 60);
  const pool = hasFullSyncedCatalog
    ? (catalogCourses as string[])
    : Array.from(new Set([...DIU_ALL_COURSES, ...(catalogCourses || [])]));

  if (!DIU_DEPARTMENTS.includes(normalizedDept)) {
    return pool;
  }

  return pool.filter((course) => inferCourseDepartments(course).includes(normalizedDept));
}

export function formatBuildingRoomName(building: BuildingCode, roomNumber: string): string {
  if (building === 'Direct') {
    return roomNumber.trim();
  }
  const cleaned = roomNumber.trim().replace(/^(AB1|AB2|AB3|AB4|KT|Annex)[-\s]*/i, '');
  return cleaned ? `${building}-${cleaned}` : '';
}

export function parseBuildingRoomName(fullName: string): {
  building: BuildingCode;
  roomNumber: string;
} {
  const trimmed = fullName.trim();
  for (const b of BUILDING_OPTIONS) {
    if (b === 'Direct') continue;
    const regex = new RegExp(`^${b}[-\\s]+(.+)$`, 'i');
    const match = regex.exec(trimmed);
    if (match) {
      return { building: b, roomNumber: match[1].trim() };
    }
  }
  return { building: 'Direct', roomNumber: trimmed };
}

export const VALIDATION_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  MAX_ID_LEN: 128,
  MAX_FULL_NAME: 100,
  MAX_STUDENT_ID: 32,
  MAX_EMAIL: 160,
  MAX_DEPARTMENT: 40,
  MAX_BATCH: 20,
  MAX_SECTION: 20,
  MAX_COURSE: 120,
  MAX_ROOM_NAME: 60,
  MAX_EXAM_DATE: 20,
  MAX_EXAM_TIME: 40,
  MIN_ROWS: 1,
  MAX_ROWS: 20,
  MIN_COLUMNS: 1,
  MAX_COLUMNS: 20,
  MAX_EXAM_ROOMS: 20,
} as const;

export interface UserProfile {
  uid: string;
  fullName: string;
  studentId: string;
  email: string;
  department: string;
  batch: string;
  section: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminRecord {
  uid: string;
  email: string;
  grantedBy: string;
  createdAt?: unknown;
}

export interface AdminInvite {
  id: string;
  email: string;
  grantedBy: string;
  createdAt?: unknown;
}

export function emailToInviteId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .slice(0, VALIDATION_LIMITS.MAX_ID_LEN);
}

export interface AcademicCatalog {
  departments: string[];
  batches: string[];
  sections: string[];
  courses: string[];
  isPublished: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface ExamRoom {
  id: string;
  name: string;
  rows: number;
  columns: number;
  columnSeats?: number[];
  totalSeats: number;
  isPublished: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function getRoomColumnSeatCounts(
  room: Pick<ExamRoom, 'rows' | 'columns' | 'columnSeats'>
): number[] {
  const cols = Math.max(1, Math.min(VALIDATION_LIMITS.MAX_COLUMNS, Math.trunc(room.columns || 1)));
  const fallbackRows = Math.max(
    1,
    Math.min(VALIDATION_LIMITS.MAX_ROWS, Math.trunc(room.rows || 1))
  );
  if (Array.isArray(room.columnSeats) && room.columnSeats.length === cols) {
    return room.columnSeats.map((val) => {
      const n = Math.trunc(Number(val));
      if (Number.isNaN(n)) return fallbackRows;
      return Math.max(VALIDATION_LIMITS.MIN_ROWS, Math.min(VALIDATION_LIMITS.MAX_ROWS, n));
    });
  }
  return Array.from({ length: cols }, () => fallbackRows);
}

export interface Exam {
  id: string;
  department: string;
  slot?: ExamSlot;
  batch: string;
  section: string;
  course: string;
  examDate: string;
  examTime: string;
  roomIds: string[];
  roomSeats?: Record<string, string[]>;
  isPublished: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const EXAM_SLOT_DEFAULT_TIMES: Record<ExamSlot, string> = {
  A: '09:00 AM - 11:00 AM',
  B: '11:30 AM - 01:30 PM',
  C: '02:00 PM - 04:00 PM',
  D: '04:30 PM - 06:30 PM',
};

export function parseClockMinutes(clockStr: string): number | null {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*$/i.exec(clockStr);
  if (!m) return null;
  let hours = Number(m[1]);
  const minutes = m[2] ? Number(m[2]) : 0;
  const meridiem = m[3]?.toLowerCase();
  if (minutes < 0 || minutes > 59) return null;
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (hours === 12) hours = 0;
    if (meridiem === 'pm') hours += 12;
  } else if (hours < 0 || hours > 23) {
    return null;
  }
  return hours * 60 + minutes;
}

export function parseTimeRangeMinutes(
  timeStr: string
): { start: number; end: number } | null {
  const cleaned = timeStr.trim().replace(/\s+to\s+/i, ' - ').replace(/[–—]/g, '-');
  const parts = cleaned.split('-');
  if (parts.length !== 2) return null;
  const start = parseClockMinutes(parts[0]);
  const end = parseClockMinutes(parts[1]);
  if (start === null || end === null || end <= start) return null;
  return { start, end };
}

export function doExamTimesOverlap(timeA: string, timeB: string): boolean {
  const normA = timeA.trim().toLowerCase().replace(/\s+/g, ' ');
  const normB = timeB.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  const rangeA = parseTimeRangeMinutes(timeA);
  const rangeB = parseTimeRangeMinutes(timeB);
  if (rangeA && rangeB) {
    return rangeA.start < rangeB.end && rangeB.start < rangeA.end;
  }
  return false;
}

export function doExamsScheduleOverlap(
  a: { examDate: string; slot?: ExamSlot | ''; examTime: string },
  b: { examDate: string; slot?: ExamSlot | ''; examTime: string }
): boolean {
  const dateA = a.examDate.trim();
  const dateB = b.examDate.trim();
  if (!dateA || !dateB || dateA !== dateB) return false;
  if (a.slot && b.slot && a.slot === b.slot) return true;
  return doExamTimesOverlap(a.examTime, b.examTime);
}

export function getRoomAllSeatKeys(
  room: Pick<ExamRoom, 'rows' | 'columns' | 'columnSeats'>
): string[] {
  const colSeatCounts = getRoomColumnSeatCounts(room);
  const keys: string[] = [];
  for (let col = 1; col <= colSeatCounts.length; col++) {
    const limit = colSeatCounts[col - 1];
    for (let row = 1; row <= limit; row++) {
      keys.push(seatKey(row, col));
    }
  }
  return keys;
}

export interface RoomScheduleSeatStatus {
  fullRoomBlocked: boolean;
  blockingWholeRoomExams: Exam[];
  bookedSeatOwners: Map<string, Exam>;
}

export function getRoomScheduleSeatStatus(
  candidate: {
    id?: string;
    examDate: string;
    slot?: ExamSlot | '';
    examTime: string;
  },
  roomId: string,
  existingExams: Exam[]
): RoomScheduleSeatStatus {
  const blockingWholeRoomExams: Exam[] = [];
  const bookedSeatOwners = new Map<string, Exam>();
  if (!candidate.examDate.trim()) {
    return { fullRoomBlocked: false, blockingWholeRoomExams, bookedSeatOwners };
  }

  for (const ex of existingExams) {
    if (candidate.id && ex.id === candidate.id) continue;
    if (!doExamsScheduleOverlap(candidate, ex)) continue;
    if (!ex.roomIds.includes(roomId)) continue;

    const exRoomSeats = ex.roomSeats?.[roomId];
    if (!exRoomSeats || !Array.isArray(exRoomSeats)) {
      blockingWholeRoomExams.push(ex);
    } else {
      for (const k of exRoomSeats) {
        if (!bookedSeatOwners.has(k)) {
          bookedSeatOwners.set(k, ex);
        }
      }
    }
  }

  return {
    fullRoomBlocked: blockingWholeRoomExams.length > 0,
    blockingWholeRoomExams,
    bookedSeatOwners,
  };
}

export function findRoomConflicts(
  candidate: {
    id?: string;
    examDate: string;
    slot?: ExamSlot | '';
    examTime: string;
    roomIds: string[];
    roomSeats?: Record<string, string[]>;
  },
  existingExams: Exam[]
): Map<string, Exam[]> {
  const targetRoomSet = new Set(candidate.roomIds);
  const conflicts = new Map<string, Exam[]>();
  if (targetRoomSet.size === 0 || !candidate.examDate.trim()) return conflicts;

  for (const ex of existingExams) {
    if (candidate.id && ex.id === candidate.id) continue;
    if (!doExamsScheduleOverlap(candidate, ex)) continue;
    for (const roomId of ex.roomIds) {
      if (!targetRoomSet.has(roomId)) continue;
      const candSeats = candidate.roomSeats?.[roomId];
      const exSeats = ex.roomSeats?.[roomId];
      let overlaps = false;
      if (!candSeats || !exSeats) {
        overlaps = true;
      } else {
        const exSeatSet = new Set(exSeats);
        overlaps = candSeats.some((k) => exSeatSet.has(k));
      }
      if (!overlaps) continue;
      const list = conflicts.get(roomId) || [];
      list.push(ex);
      conflicts.set(roomId, list);
    }
  }
  return conflicts;
}

export interface RoomSeatStatus {
  roomId: string;
  occupiedSeats: string[];
  outOfUseSeats: string[];
  isPublished: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface ColumnAvailability {
  columnIndex: number;
  totalSeatsInColumn: number;
  occupiedCount: number;
  outOfUseCount: number;
  availableSeats: number;
}

export interface RoomAvailabilitySummary {
  room: ExamRoom;
  seatStatus: RoomSeatStatus | undefined;
  totalSeats: number;
  occupiedCount: number;
  outOfUseCount: number;
  availableSeats: number;
  isFull: boolean;
  columns: ColumnAvailability[];
  occupiedSet: Set<string>;
  outOfUseSet: Set<string>;
}

export function seatKey(row: number, col: number): string {
  return `${row}-${col}`;
}

export function computeRoomAvailability(
  room: ExamRoom,
  seatStatus?: RoomSeatStatus
): RoomAvailabilitySummary {
  const colSeatCounts = getRoomColumnSeatCounts(room);
  const occupiedSet = new Set<string>();
  const outOfUseSet = new Set<string>();

  if (seatStatus) {
    for (const key of seatStatus.occupiedSeats) {
      const [r, c] = key.split('-').map(Number);
      const colLimit = c >= 1 && c <= colSeatCounts.length ? colSeatCounts[c - 1] : 0;
      if (r >= 1 && r <= colLimit) {
        occupiedSet.add(key);
      }
    }
    for (const key of seatStatus.outOfUseSeats) {
      const [r, c] = key.split('-').map(Number);
      const colLimit = c >= 1 && c <= colSeatCounts.length ? colSeatCounts[c - 1] : 0;
      if (r >= 1 && r <= colLimit && !occupiedSet.has(key)) {
        outOfUseSet.add(key);
      }
    }
  }

  const columns: ColumnAvailability[] = [];
  for (let col = 1; col <= colSeatCounts.length; col++) {
    const colSeatLimit = colSeatCounts[col - 1];
    let colOccupied = 0;
    let colOutOfUse = 0;
    for (let row = 1; row <= colSeatLimit; row++) {
      const key = seatKey(row, col);
      if (occupiedSet.has(key)) {
        colOccupied++;
      } else if (outOfUseSet.has(key)) {
        colOutOfUse++;
      }
    }
    columns.push({
      columnIndex: col,
      totalSeatsInColumn: colSeatLimit,
      occupiedCount: colOccupied,
      outOfUseCount: colOutOfUse,
      availableSeats: Math.max(0, colSeatLimit - colOccupied - colOutOfUse),
    });
  }

  const totalSeats = colSeatCounts.reduce((sum, count) => sum + count, 0);
  const occupiedCount = occupiedSet.size;
  const outOfUseCount = outOfUseSet.size;
  const availableSeats = Math.max(0, totalSeats - occupiedCount - outOfUseCount);

  return {
    room,
    seatStatus,
    totalSeats,
    occupiedCount,
    outOfUseCount,
    availableSeats,
    isFull: availableSeats === 0,
    columns,
    occupiedSet,
    outOfUseSet,
  };
}
