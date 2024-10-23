from PIL import Image

def read_heightmap():
    # Open the image
    image = Image.open("Mountain Range 8k Height Map\\Mountain Range Height Map PNG.png")
    # Convert the image to grayscale (if not already)
    grayscale_image = image.convert("L")

    # Load pixel data
    pixel_data = grayscale_image.load()

    # Get the dimensions of the image
    width, height = grayscale_image.size
    print(f"Image size: {width}x{height}")

    return width, height, pixel_data

def get_height(pixel_data, x, z, max_height):
    """Helper function to normalize height values."""
    return (pixel_data[x, z] / 255) * max_height

def parse_obj(width, depth, pixel_data):
    max_height = 250 # ADJUST FOR THE HEIGHTMAP FOR TUNING
    max_width = 500
    max_depth = 500

    base_sampling_step = 100 # ADJUST FOR THE HEIGHTMAP FOR TUNING
    height_threshold = 20  # ADJUST FOR THE HEIGHTMAP FOR TUNING

    vertex_count_x = []  # Track the number of vertices generated in the x direction per z slice

    x = 0
    with open("test.obj", "w") as file:
        # Generate vertices
        while x < width:
            z = 0
            count_x = 0  # Count the vertices along the x-axis for each row
            while z < depth:
                y = get_height(pixel_data, x, z, max_height)

                # Write vertex data
                file.write(f"v {(float(x) / width) * max_width} {y} {(float(z) / depth) * max_depth}\n") # Track the grid position

                count_x += 1

                # Check height differences with neighbors and adjust sampling step dynamically
                if z + base_sampling_step < depth and x + base_sampling_step < width:
                    neighbor_height_x = get_height(pixel_data, x + base_sampling_step, z, max_height)
                    neighbor_height_z = get_height(pixel_data, x, z + base_sampling_step, max_height)

                    height_diff_x = abs(y - neighbor_height_x)
                    height_diff_z = abs(y - neighbor_height_z)

                    # Adaptive scaling logic
                    if height_diff_x > height_threshold or height_diff_z > height_threshold:
                        sampling_step = base_sampling_step // 2
                    else:
                        sampling_step = base_sampling_step  # Use default step size
                else:
                    sampling_step = base_sampling_step

                z += sampling_step

            vertex_count_x.append(count_x)
            x += sampling_step

        # Generate faces based on vertices
        for i in range(len(vertex_count_x) - 1):
            for j in range(vertex_count_x[i] - 1):
                v1 = i * vertex_count_x[i] + j + 1
                v2 = v1 + 1
                v3 = v1 + vertex_count_x[i]
                v4 = v3 + 1

                file.write(f"f {v1} {v2} {v3}\n")
                file.write(f"f {v2} {v4} {v3}\n")

    print("Adaptive mesh generation complete!")

# Main execution
width, depth, pixel_data = read_heightmap()
parse_obj(width, depth, pixel_data)
