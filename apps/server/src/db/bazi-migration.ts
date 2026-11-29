/** Additive migration: historical snapshot contents and IDs remain untouched. */
export const BAZI_MIGRATION = `
SELECT set_config('dongxuan.snapshot_writer','v2',true);
ALTER TABLE charts ADD COLUMN birth_profile jsonb;
UPDATE charts c SET birth_profile = jsonb_build_object('calendar',c.calendar,'date',c.date_str,'timeIndex',c.time_index,'gender',c.gender,'isLeapMonth',c.is_leap_month)
  || coalesce((SELECT jsonb_build_object('clock',s.input->>'clock') FROM chart_snapshots s WHERE s.chart_id=c.id AND s.kind='base' AND s.input->>'clock' IS NOT NULL),'{}'::jsonb);
ALTER TABLE chart_snapshots ADD COLUMN system varchar(16) NOT NULL DEFAULT 'ziwei' CHECK(system IN ('ziwei','bazi')),
 ADD COLUMN is_current boolean NOT NULL DEFAULT true,
 ADD COLUMN stale boolean NOT NULL DEFAULT false;
DROP INDEX one_base_per_chart;
CREATE UNIQUE INDEX one_current_base_per_system ON chart_snapshots(chart_id,system) WHERE kind='base' AND is_current;
ALTER TABLE chart_snapshots ADD CONSTRAINT snapshot_system_identity UNIQUE(id,user_id,chart_id,system);
ALTER TABLE chart_snapshots ADD CONSTRAINT snapshot_base_system_owner FOREIGN KEY(base_snapshot_id,user_id,chart_id,system) REFERENCES chart_snapshots(id,user_id,chart_id,system);
CREATE FUNCTION check_snapshot_base_kind() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.kind='view' AND NOT EXISTS(SELECT 1 FROM chart_snapshots WHERE id=NEW.base_snapshot_id AND kind='base') THEN
  RAISE EXCEPTION '视图必须引用同体系基础盘' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER snapshot_base_kind BEFORE INSERT OR UPDATE ON chart_snapshots FOR EACH ROW EXECUTE FUNCTION check_snapshot_base_kind();
`;
