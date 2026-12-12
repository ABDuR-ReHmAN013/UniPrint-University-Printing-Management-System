import * as orders from "../services/orders.js";
import * as files from "../services/files.js";
export const quote = async (req, res) =>
  res.json(await orders.quote(req.user, req.body));
export const create = async (req, res) =>
  res.status(201).json(await orders.create(req.user, req.body));
export const details = async (req, res) =>
  res.json(await orders.detail(req.user, req.params.id));
export const cancel = async (req, res) =>
  res.json(await orders.transition(req.user, req.params.id, "Cancelled"));
export const update = async (req, res) =>
  res.json(
    await orders.transition(
      req.user,
      req.params.id,
      req.body.status,
      req.body.reason,
    ),
  );
export const pickup = (collect) => async (req, res) =>
  res.json(await orders.pickup(req.user, req.params.id, req.body, collect));
export const upload = async (req, res) =>
  res.status(201).json(await files.upload(req.user, req.file));
export async function download(req, res) {
  const doc = await files.download(req.user, req.params.id);
  res.download(files.filePath(doc.storage_key), doc.original_name);
}
