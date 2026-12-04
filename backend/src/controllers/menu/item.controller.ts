import type { RequestHandler } from 'express';
import type { MulterFile } from '@/middlewares/multer';

import {
  listMenuItems,
  getMenuItem,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from '@/services/menu/menu.service';
import { uploadMenuImage } from '@/services/cloudinary/cloudinary.service';
import { sendSuccess, sendPaginated } from '@/utils/response';

// Type for multipart form data body
interface MenuItemFormBody {
  category_id?: string;
  name?: string;
  description?: string;
  image_url?: string;
  base_price?: string;
  is_veg?: string;
  prep_time_min?: string;
  sort_order?: string;
  is_active?: string;
}

// Extend Request to include typed body and file
interface MenuItemRequest extends Express.Request {
  body: MenuItemFormBody;
  file?: MulterFile;
}

export const listMenuItemsController: RequestHandler = async (req, res, next) => {
  try {
    const filters = req.query as unknown as {
      page: number;
      limit: number;
      category_id?: string;
      is_active?: boolean;
      is_veg?: boolean;
      search?: string;
    };

    const result = await listMenuItems(req.user!, filters);

    sendPaginated(res, result.items, {
      page: result.page,
      limit: result.limit,
      total: result.total,
    });
  } catch (error) {
    next(error);
  }
};

export const getMenuItemController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };

    const item = await getMenuItem(req.user!, id);

    sendSuccess(res, { item });
  } catch (error) {
    next(error);
  }
};

export const createMenuItemController: RequestHandler = async (req: MenuItemRequest, res, next) => {
  try {
    // Handle image upload if file provided
    let imageUrl: string | undefined;
    if (req.file) {
      const uploadResult = await uploadMenuImage(req.file);
      imageUrl = uploadResult.url;
    }

    // Validation middleware ensures required fields are present
    const input = {
      category_id: req.body.category_id!,
      name: req.body.name!,
      description: req.body.description ?? undefined,
      image_url: imageUrl ?? req.body.image_url ?? undefined,
      base_price: Number(req.body.base_price),
      is_veg: req.body.is_veg === 'true' ? true : req.body.is_veg === 'false' ? false : undefined,
      prep_time_min: req.body.prep_time_min ? Number(req.body.prep_time_min) : undefined,
      sort_order: req.body.sort_order ? Number(req.body.sort_order) : 0,
    };

    const item = await createMenuItem(req.user!, input);

    sendSuccess(res, { item }, { status: 201 });
  } catch (error) {
    next(error);
  }
};

export const updateMenuItemController: RequestHandler = async (req: MenuItemRequest, res, next) => {
  try {
    const { id } = req.params as { id: string };

    // Handle image upload if file provided
    let imageUrl: string | null | undefined;
    if (req.file) {
      const uploadResult = await uploadMenuImage(req.file);
      imageUrl = uploadResult.url;
    } else if (req.body.image_url !== undefined) {
      // Explicit image_url provided (could be empty string to remove)
      imageUrl = req.body.image_url === '' ? null : req.body.image_url;
    }

    const input: Record<string, unknown> = {};
    if (req.body.category_id) input.category_id = req.body.category_id;
    if (req.body.name) input.name = req.body.name;
    if (req.body.description !== undefined) input.description = req.body.description === '' ? null : req.body.description;
    if (imageUrl !== undefined) input.image_url = imageUrl;
    if (req.body.base_price) input.base_price = Number(req.body.base_price);
    if (req.body.is_veg !== undefined) input.is_veg = req.body.is_veg === 'true' ? true : req.body.is_veg === 'false' ? false : undefined;
    if (req.body.prep_time_min) input.prep_time_min = Number(req.body.prep_time_min);
    if (req.body.sort_order) input.sort_order = Number(req.body.sort_order);
    if (req.body.is_active !== undefined) input.is_active = req.body.is_active === 'true';

    const item = await updateMenuItem(req.user!, id, input);

    sendSuccess(res, { item });
  } catch (error) {
    next(error);
  }
};

export const deleteMenuItemController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };

    const item = await deleteMenuItem(req.user!, id);

    sendSuccess(res, { item });
  } catch (error) {
    next(error);
  }
};
