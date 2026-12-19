
CREATE OR REPLACE FUNCTION public.hs_delete_group(g uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.is_group_admin(g) THEN
        RAISE EXCEPTION 'Only group admins can delete this group';
    END IF;

    PERFORM pg_advisory_xact_lock(hashtext(g::text));

    IF NOT EXISTS (
        SELECT 1 FROM public.groups WHERE id = g
    ) THEN
        RAISE EXCEPTION 'Group not found';
    END IF;

    DELETE FROM public.expense_splits
    WHERE expense_id IN (
        SELECT id FROM public.expenses WHERE group_id = g
    );

    DELETE FROM public.settlements WHERE group_id = g;
    DELETE FROM public.expenses WHERE group_id = g;
    DELETE FROM public.group_members WHERE group_id = g;
    DELETE FROM public.activity WHERE group_id = g;
    DELETE FROM public.groups WHERE id = g;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.hs_delete_group(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.hs_delete_group(uuid)
TO authenticated;
