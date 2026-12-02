import * as migration_20261106_035643_initial from './20261106_035643_initial';
import * as migration_20261106_073918_blob_storage_fields from './20261106_073918_blob_storage_fields';
import * as migration_20261111_023444_gtm_container_id from './20261111_023444_gtm_container_id';
import * as migration_20261124_011407_booking_and_email_switches from './20261124_011407_booking_and_email_switches';
import * as migration_20261201_111345_search_console_verification from './20261201_111345_search_console_verification';
import * as migration_20261202_031529_opening_day_and_blog from './20261202_031529_opening_day_and_blog';

export const migrations = [
  {
    up: migration_20261106_035643_initial.up,
    down: migration_20261106_035643_initial.down,
    name: '20261106_035643_initial',
  },
  {
    up: migration_20261106_073918_blob_storage_fields.up,
    down: migration_20261106_073918_blob_storage_fields.down,
    name: '20261106_073918_blob_storage_fields',
  },
  {
    up: migration_20261111_023444_gtm_container_id.up,
    down: migration_20261111_023444_gtm_container_id.down,
    name: '20261111_023444_gtm_container_id',
  },
  {
    up: migration_20261124_011407_booking_and_email_switches.up,
    down: migration_20261124_011407_booking_and_email_switches.down,
    name: '20261124_011407_booking_and_email_switches',
  },
  {
    up: migration_20261201_111345_search_console_verification.up,
    down: migration_20261201_111345_search_console_verification.down,
    name: '20261201_111345_search_console_verification',
  },
  {
    up: migration_20261202_031529_opening_day_and_blog.up,
    down: migration_20261202_031529_opening_day_and_blog.down,
    name: '20261202_031529_opening_day_and_blog'
  },
];
