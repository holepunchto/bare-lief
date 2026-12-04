add_library(packed_relocations SHARED lib.c)

set_target_properties(
  packed_relocations
  PROPERTIES
  OUTPUT_NAME lib
)

# The relocation must land below 0x2000 so that adding a segment grows its
# encoded offset.
target_link_options(
  packed_relocations
  PRIVATE
    -Wl,--pack-dyn-relocs=android+relr
    -Wl,--no-rosegment
)

bare_target(target)

install(
  TARGETS packed_relocations
  DESTINATION ${CMAKE_CURRENT_LIST_DIR}/${target}
  COMPONENT fixtures
  EXCLUDE_FROM_ALL
)
