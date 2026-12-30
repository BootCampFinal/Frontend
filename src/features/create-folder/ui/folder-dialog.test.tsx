import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { FolderDialog } from "./folder-dialog";

beforeEach(() => {
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

const mountain = { id: 12, name: "산", isDefault: false };

test.each([
  { title: "새로 만들 때", folder: undefined, button: "만들기", call: "POST /api/rooms/7/folders" },
  { title: "이름을 바꿀 때", folder: mountain, button: "바꾸기", call: "PATCH /api/rooms/7/folders/12" },
])("$title 이미 있는 이름이면 이름 칸에 알리고, 고치면 저장된다", async ({ folder, button, call }) => {
  const onSaved = vi.fn();
  render(<FolderDialog roomId={7} folder={folder} onClose={vi.fn()} onSaved={onSaved} />);
  const input = screen.getByRole("textbox", { name: "폴더 이름" });
  const save = screen.getByRole("button", { name: button });
  await userEvent.clear(input);
  await userEvent.type(input, "바다");
  refuse(409, "CONFLICT");
  await userEvent.click(save);
  await waitFor(() => expect(input).toHaveAccessibleDescription("이미 있는 폴더예요. 다른 이름을 적어 주세요."));
  expect(input).toHaveFocus();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(onSaved).not.toHaveBeenCalled();

  await userEvent.type(input, " 2");
  expect(input).not.toHaveAccessibleDescription();
  accept({ id: 12, version: 3 });
  await userEvent.click(save);
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(12));
  expect(calls()).toEqual([call, call]);
  expect(sentBody()).toEqual({ name: "바다 2" });
});
