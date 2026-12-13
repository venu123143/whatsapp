import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectActiveSheet } from "@/store/selectors";
import { setActiveSheet, type SideSheetType } from "@/store/slices/uiSlice";

type OpenableSheet = Exclude<SideSheetType, "none">;

/**
 * Binds a component to one of the globally managed side sheets so every sheet
 * opens, closes and reads its visibility the same way.
 */
export function useSideSheet(sheet: OpenableSheet) {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((state) => selectActiveSheet(state) === sheet);

  const open = useCallback(() => dispatch(setActiveSheet(sheet)), [dispatch, sheet]);
  const close = useCallback(() => dispatch(setActiveSheet("none")), [dispatch]);
  const switchTo = useCallback(
    (next: OpenableSheet) => dispatch(setActiveSheet(next)),
    [dispatch]
  );

  return { isOpen, open, close, switchTo };
}
