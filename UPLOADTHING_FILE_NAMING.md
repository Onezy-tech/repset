# UploadThing File Naming System

## Overview

The UploadThing file upload system has been updated to automatically rename uploaded files with gym-specific information for better organization and identification.

## File Naming Convention

When uploading files for gym-related endpoints, files are automatically renamed using the following pattern:

```
{sanitized_gym_name}_{gym_id}_{file_type}.{extension}
```

### Examples

- **Logo**: `Fitness_World_gym123_logo.jpg`
- **Cover Image**: `Fitness_World_gym123_cover.png`
- **Gallery Images**: `Fitness_World_gym123_gallery_1634567890123.jpg`

## Supported Endpoints

The following UploadThing endpoints support automatic file renaming:

1. **gymLogo** - Gym logo images
2. **gymCoverImage** - Gym cover/hero images  
3. **gymGallery** - Gym gallery images

## Implementation Details

### Backend Changes

The UploadThing core configuration (`src/app/api/uploadthing/core.ts`) has been updated to:

1. Accept optional `gymName` and `gymId` parameters via input validation
2. Sanitize gym names by replacing non-alphanumeric characters with underscores
3. Generate custom filenames in the `onUploadComplete` callback
4. Add timestamps to gallery images to ensure uniqueness

### Frontend Changes

Components that use gym-related uploads now pass gym information:

1. **BrandingMediaStep** - Updated to accept and pass `gymName` and `gymId` props
2. **FileUpload** - Updated to accept and forward gym information to UploadThing
3. **GymImageGallery** - Updated to pass gym data to FileUpload components

## Usage

### During Gym Registration

```tsx
<BrandingMediaStep
  data={gymData.branding}
  onChange={(d) => update("branding", d)}
  gymName={gymData.basics.gymName}
  gymId={undefined} // Not available during registration
/>
```

### In Gym Management

```tsx
<FileUpload
  endpoint="gymLogo"
  onUploadComplete={handleUploadComplete}
  gymName={gym?.name}
  gymId={gymId}
/>
```

## Benefits

1. **Better Organization**: Files are clearly identified by gym name and ID
2. **Easier Management**: Uploaded files can be easily traced back to specific gyms
3. **Conflict Prevention**: Unique naming prevents file conflicts between gyms
4. **Debugging**: Easier to identify which gym uploaded which files

## Fallback Behavior

If gym information is not provided or unavailable:
- Files retain their original names
- System continues to function normally
- No errors are thrown

## File Structure Example

```
UploadThing Storage/
├── Fitness_World_gym123_logo.jpg
├── Fitness_World_gym123_cover.png
├── Fitness_World_gym123_gallery_1634567890123.jpg
├── PowerHouse_Gym_gym456_logo.png
├── PowerHouse_Gym_gym456_cover.jpg
└── ...
```

This naming system makes it much easier to manage and organize gym-related media files in the UploadThing storage.