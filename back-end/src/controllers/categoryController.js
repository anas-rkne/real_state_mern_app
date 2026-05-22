// src/controllers/categoryController.js
const Category = require('../models/Category');
const Property = require('../models/Property');

// ==================== CATEGORY OPERATIONS ====================

// @desc    Get all categories
// @route   GET /api/v1/categories
// @access  Public
const getCategories = async (req, res, next) => {
  try {
    const { isActive = true } = req.query;

    const query = {};
    if (isActive === 'true') query.isActive = true;

    const categories = await Category.find(query)
      .sort({ sortOrder: 1, nameAr: 1 });

    // Get property count for each category
    const categoriesWithCount = await Promise.all(
      categories.map(async (category) => {
        const count = await Property.countDocuments({
          category: category._id,
          status: 'published',
        });
        
        return {
          ...category.toObject(),
          propertyCount: count,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: categoriesWithCount.length,
      data: categoriesWithCount,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get category by ID
// @route   GET /api/v1/categories/:id
// @access  Public
const getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    // Get properties in this category
    const properties = await Property.find({
      category: id,
      status: 'published',
    })
      .limit(10)
      .select('title price location.city images thumbnail');

    const propertyCount = await Property.countDocuments({
      category: id,
      status: 'published',
    });

    res.status(200).json({
      success: true,
      data: {
        ...category.toObject(),
        propertyCount,
        recentProperties: properties,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new category (admin only)
// @route   POST /api/v1/categories
// @access  Private (Admin only)
const createCategory = async (req, res, next) => {
  try {
    const { name, nameAr, icon, color, description, sortOrder } = req.body;

    // Check if category already exists
    const existingCategory = await Category.findOne({
      $or: [{ name }, { nameAr }],
    });

    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: 'Category already exists',
      });
    }

    const category = await Category.create({
      name,
      nameAr,
      icon: icon || '🏠',
      color: color || '#3498db',
      description: description || '',
      sortOrder: sortOrder || 0,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update category (admin only)
// @route   PUT /api/v1/categories/:id
// @access  Private (Admin only)
const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, nameAr, icon, color, description, sortOrder, isActive } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    // Update fields
    if (name) category.name = name;
    if (nameAr) category.nameAr = nameAr;
    if (icon) category.icon = icon;
    if (color) category.color = color;
    if (description !== undefined) category.description = description;
    if (sortOrder !== undefined) category.sortOrder = sortOrder;
    if (isActive !== undefined) category.isActive = isActive;

    await category.save();

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete category (admin only)
// @route   DELETE /api/v1/categories/:id
// @access  Private (Admin only)
const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    // Check if category has properties
    const propertyCount = await Property.countDocuments({ category: id });
    if (propertyCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category with ${propertyCount} associated properties. Please reassign or delete the properties first.`,
      });
    }

    await category.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get category statistics
// @route   GET /api/v1/categories/stats
// @access  Public
const getCategoryStats = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true });

    const stats = await Promise.all(
      categories.map(async (category) => {
        const count = await Property.countDocuments({
          category: category._id,
          status: 'published',
        });
        
        const avgPrice = await Property.aggregate([
          {
            $match: {
              category: category._id,
              status: 'published',
            },
          },
          {
            $group: {
              _id: null,
              avg: { $avg: '$price' },
            },
          },
        ]);

        return {
          id: category._id,
          name: category.name,
          nameAr: category.nameAr,
          icon: category.icon,
          color: category.color,
          propertyCount: count,
          averagePrice: Math.round(avgPrice[0]?.avg || 0),
        };
      })
    );

    // Sort by property count
    stats.sort((a, b) => b.propertyCount - a.propertyCount);

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryStats,
};