#! python3
"""
DAAD 5-1  |  Virtual Game Development Center, Studio IX  -  parametric Grasshopper rebuild
-----------------------------------------------------------------------------
Rebuilt from DAAD_5-1.dae (SketchUp 2025 export) as a Grasshopper
Python 3 Script component (Rhino 8 / Rhino 9, Grasshopper 1).

Units  : metres
Origin : SketchUp model origin (site south-west corner), Z = 0 at courtyard base,
         ground / site level = +3.40

Inputs (all optional - defaults reproduce the SketchUp model)
  floor_h      tower floor-to-floor (4.572 = 15 ft)
  slab_t       tower slab / spandrel band depth
  base_floors  floors in the glazed tower base (5.49 -> transfer level)
  lean_floors  floors in the leaning section
  lean_shift   horizontal shift per leaning floor (west, -X)
  shaft_floors floors in the vertical shaft
  crown_angle  slope of the crown roof in degrees (25.005 in the DAE)
  tower_w      tower width  (X)
  tower_d      tower depth  (Y)
  mull_tower   tower curtain-wall module
  mull_podium  podium curtain-wall module
  mull_w       mullion face width
  mull_d       mullion depth (major fins; minor = 40 %)
  transoms     transom divisions per floor
  cantilever   x of the south gallery's west tip (smaller = longer cantilever)
  show_context build the surrounding city blocks from the context JSON
  context_path path to DAAD_5-1_context.json
  bake_now     True -> bake everything to layers  DAAD 5-1::...
  facade_detail  podium two-tone cladding (dark bands + accent panels) from DAAD_5-1_facade.json
  panel_w      cladding panel width  (vertical joint spacing)
  panel_h      cladding panel height (horizontal joint spacing)

Outputs
  site, landscape, podium, podium_dark, glass, mullions, slabs,
  structure, context, paving, accents, joints, info
"""
import math
import json
import os

import System
import Rhino
import Rhino.Geometry as rg
import Grasshopper

TOL = 0.001
ZV = rg.Vector3d(0, 0, 1)

# =============================================================================
# MEASURED DATA  (metres, model coordinates, taken from DAAD_5-1.dae)
# =============================================================================
GROUND_Z = 3.40
SITE = [(0.37, 89.05), (138.10, 93.83), (138.63, 78.43), (132.15, 0.02), (40.78, 0.02),
        (35.06, 1.09), (29.53, 2.90), (21.80, 6.94), (15.00, 12.41), (11.13, 16.75),
        (7.86, 21.55), (0.89, 73.82)]
PLAZA = [(0.72, 74.51), (13.33, 74.51), (22.91, 81.21), (24.00, 78.42), (39.24, 78.42),
         (39.24, 58.30), (40.48, 56.32), (40.48, 51.99), (32.66, 46.51), (28.57, 46.51),
         (28.57, 38.85), (36.56, 33.25), (41.14, 33.25), (41.14, 25.00), (67.08, 25.00),
         (76.79, 31.80), (91.32, 31.80), (91.32, 13.47), (90.03, 13.47), (78.65, 5.50),
         (78.65, 0.64), (56.60, 0.63), (51.59, 3.68), (37.54, 3.68), (17.00, 18.06),
         (17.00, 39.86), (6.82, 47.27), (4.24, 47.27)]
PAVING = [(26.38, 58.07), (34.22, 58.07), (34.22, 61.12), (50.77, 61.12), (50.77, 31.64),
          (86.23, 31.64), (86.23, 58.54), (119.90, 58.54), (119.90, 53.50), (121.46, 53.50),
          (121.46, 48.93), (119.90, 48.93), (119.90, 8.26), (30.95, 8.26), (30.95, 14.35),
          (26.38, 14.35)]
GF_SLAB = [(34.00, 57.35), (85.64, 57.35), (85.64, 9.31), (122.17, 9.31), (122.17, 88.52),
           (34.00, 88.52)]
GF_Z = (4.20, 5.10)

COURT = (50.90, 86.10, 31.70, 58.00)              # sunken-plinth courtyard box, z 0 -> 3.40
COURT_TREES = [(53.0, 54.3), (84.6, 54.6), (75.9, 48.8), (52.6, 41.0), (58.6, 40.4), (84.4, 41.4)]
STREET_PLANTERS = [(90.8, 5.7), (103.97, 5.67), (115.78, 5.67)]

# -----------------------------------------------------------------------------
# DIAGONALS - angles from horizontal (deg), measured by least-squares plane / axis
# fits on the raw DAE mesh. Every sloped element below is built from these angles.
# -----------------------------------------------------------------------------
ANG = {
    'gallery_nose': 61.207,      # glazed west nose of the cantilever gallery
    'tail_top': 33.033,          # gallery tail, top (glass) surface
    'tail_soffit': 32.467,       # gallery tail, underside
    'bridge_top': 24.306,        # ramped bridge, top surface
    'bridge_soffit': 26.019,     # ramped bridge, underside
    'bridge_end': 61.152,        # ramped bridge, sloped south end
    'north_wall': 44.182,        # north hall, leaning west wall
    'east_wedge': 45.324,        # east block, sloped north end
    'east_band_chamfer': 24.56,  # east block dark base band, chamfered west end
    'stairs': 35.00,             # tower feature stairs
}
# tower lean = lean_shift / floor_h  (3.048 m per 4.572 m = 10 ft per 15 ft = 33.690 deg from vertical)
# crown roof slope = crown_angle input (25.005 deg in the DAE)


def run_of(rise, ang_deg):
    """horizontal run of a slope with the given rise and angle from horizontal"""
    return rise / math.tan(math.radians(ang_deg))


# North hall (lower enclosure leans out to the west, upper bar on top)
N_Y0 = 58.07
N_LOW_Z = (5.10, 17.50)
N_WALL_TOP_X = 30.14                               # leaning west wall at z 17.50
N_WALL_BOT_X = N_WALL_TOP_X + run_of(N_LOW_Z[1] - N_LOW_Z[0], ANG['north_wall'])
N_LOW_BOT = [(N_WALL_BOT_X, N_Y0), (86.24, N_Y0), (86.24, 88.90), (N_WALL_BOT_X, 88.90)]   # z 5.10
N_LOW_TOP = [(N_WALL_TOP_X, N_Y0), (86.24, N_Y0), (86.24, 88.90), (N_WALL_TOP_X, 88.90)]   # z 17.50
N_UP = (26.30, 86.24, N_Y0, 88.52, 17.50, 23.10)
N_UP_NOTCH = (87.60, -1.283, 96.951)   # NE end of the upper north block steps back to y 87.60 east of x = a*z + b

# South gallery (cantilever) - section in XZ, extruded along Y
GAL_Y = (7.74, 31.64)
GAL_TIP = 17.03                                   # nose tip at roof level (cantilever input default)
GAL_TOP, GAL_BOT = 33.50, 22.10
TAIL_END = (85.80, 24.12, 12.80)                  # tail lands on the east block: x, top z, underside z
# glazed openings in the gallery side walls, exact outlines from the DAE (x, z)
GAL_OPEN_S = [(36.76, 29.90), (34.47, 33.26), (71.59, 33.26), (76.77, 29.90)]   # south ribbon
GAL_OPEN_N = [(36.84, 29.90), (34.55, 33.26), (71.24, 33.26), (76.40, 29.90)]   # north ribbon
GAL_OPEN_NW = (24.22, 33.26, 26.48)               # north glazing behind the nose: z0, z1, x1 (x0 = nose line)
GAL_RECESS = 0.45                                 # south ribbon glass set back from the cladding face
GAL_N_PROUD = 0.26                                # north (courtyard) ribbons: glass 0.26 m proud of the face
GAL_MULL_X0, GAL_TRANSOM_Z = 1.595, 31.495        # ribbon mullion grid origin (1.8 m module) and transom
GAL_FLOORS = [(25.90, 21.12), (29.70, 19.09)]     # (z, x-start) internal floors seen through the nose

# Ramped bridge between gallery and north hall - section in YZ, extruded along X
BRIDGE_X = (26.33, 49.76)
_BR_TOP, _BR_BOT, _BR_S_Y = 17.45, 11.90, 8.20      # flat top, flat underside, south end at top
_BR_N_TOP, _BR_N_SOFFIT = 23.10, 17.45              # where the ramps meet the north hall (y = N_Y0)
BRIDGE_YZ = [(_BR_S_Y, _BR_TOP),
             (N_Y0 - run_of(_BR_N_TOP - _BR_TOP, ANG['bridge_top']), _BR_TOP),
             (N_Y0, _BR_N_TOP), (N_Y0, _BR_N_SOFFIT),
             (N_Y0 - run_of(_BR_N_SOFFIT - _BR_BOT, ANG['bridge_soffit']), _BR_BOT),
             (_BR_S_Y + run_of(_BR_TOP - _BR_BOT, ANG['bridge_end']), _BR_BOT)]

# East block lifted over the portico + glazed lobby below
E_BLOCK = (85.75, 121.28, 7.64, 59.11, 12.60, 24.10)
E_FACE_X = 120.70          # east face of the block body; the dark diagonal bands project to x 121.30
# facade planes whose dark plates are solid projections back to the wall: (axis, plane value, tol, depth)
DEEP_PLATES = [(0, 121.30, 0.08, 0.60)]
# glazed ground floor under the east block (DAE): glass line at y 31.72, open undercroft south of it
LOBBY = [(85.38, 31.72), (120.00, 31.72), (120.00, 42.10), (121.28, 42.10), (121.28, 58.20), (85.38, 58.20),
         (85.38, 42.10)]
LOBBY_Z = (5.10, 12.60)
LOBBY_KINDS = 'ggssnsg'
E_WEDGE = [(59.11, 12.80), (59.14 + run_of(24.10 - 12.80, ANG['east_wedge']), 12.80), (59.14, 24.10)]  # YZ
E_BAND = (12.60, 14.70, 12.79)                     # dark base band: bottom, top, height at the west end
E_BAND_X1 = 85.75 + run_of(E_BAND[1] - E_BAND[2], ANG['east_band_chamfer'])   # chamfer meets band top
PLINTH_NE = (86.24, 121.30, 59.11, 88.90, 5.10, 12.80)       # solid plinth wrapping the tower base (N + E)
# V-struts: axes fitted to the DAE members, extended to ground (3.60) and soffit (12.60)
# angles from horizontal 39.21 / 44.43 / 39.37 deg
PORTICO_STRUTS = [((85.90, 8.94, 12.60), (96.93, 8.94, 3.60)),
                  ((98.28, 9.41, 3.60), (107.46, 9.41, 12.60)),
                  ((108.53, 9.48, 12.60), (119.50, 9.48, 3.60))]
PORTICO_COLS = [(97.72, 8.94), (120.44, 9.48)]

# Glass circulation core under the gallery + its four round columns
LIFT_CORE = (38.06, 47.20, 16.30, 26.97, 3.60, 22.10)
LIFT_COLS = [(38.33, 16.40), (46.72, 16.40), (38.33, 26.89), (46.88, 27.08)]

# glazed atrium in front of the leaning west wall of the north hall (DAE)
NW_GLASS_X, NW_GF_X = 31.10, 34.10          # upper glass line, recessed ground-floor glass line
NW_Y = (58.10, 61.12, 80.44, 87.60)          # south end, GF recess start, GF recess end, north end
NW_Z = (3.40, 12.80, 17.50)                  # ground, mezzanine slab, top of the glazing
NW_FINS = [63.15, 68.55, 73.95, 79.35, 84.75]  # external fins on the glass line (0.34 deep)
# screen wall north of the tower base with a roof slab behind it (DAE)
N_SCREEN = (81.64, 105.30, 88.30, 88.60, 12.85, 18.41)
N_SCREEN_ROOF = (81.44, 99.88, 84.84, 88.30, 17.44, 17.81)
N_SCREEN_END = (100.50, 100.65, 84.85, 88.60, 12.85, 17.76)
NW_NORTH_WALL = (34.00, 43.00, 88.30, 88.60, 4.07, 12.90)   # solid north wall in front of the atrium's ground floor
NW_SOUTH_GLASS_Y = 61.12                                    # atrium ground-floor glass on the south side
E_WEST_UPSTAND = (85.06, 85.83, 18.12, 31.64, 24.05, 27.51) # end wall where the gallery tail lands on the east block
BRIDGE_PARAPET = (17.45, 18.33, 0.20, 8.21, 39.76)          # z0, z1, thickness, y0, y1 along both bridge edges + south end

# Tower
TB_X0, TB_Y0 = 89.18, 52.97          # tower-base south-west corner
LEVEL0 = 5.49                        # first tower slab level
CORE = (93.80, 102.90, 71.70, 83.60)  # concrete core (fixed in plan)
# base-floor insets (dx0, dx1, dy0, dy1) by base level index
BASE_INSETS = {1: (0, 0, 0, 2.08), 2: (0, 0, 0, 2.13), 3: (0, 0, 0, 2.13), 4: (0, 0, 2.61, 1.25), 5: (0, 0, 2.61, 1.25)}
# tower floor plans: glass line measured from the DAE at mid-floor, metres from the floor's west edge
# (lean floors: the west edge at that height) and from TB_Y0, for tower_w 28.96 x tower_d 34.00.
# 'E' = the sloped south edge of the east projection on base floors 4-5 (TB_E_SLOPE)
TOWER_PLANS = {
    4: [(0, 2.61), (27.00, 2.61), (27.00, 'E'), (28.96, 'E'), (28.96, 32.75), (0, 32.75)],
    5: [(0, 2.61), (27.00, 2.61), (27.00, 'E'), (28.96, 'E'), (28.96, 32.75), (0, 32.75)],
    6: [(0, 0), (28.96, 0), (28.96, 31.12), (15.77, 31.12), (15.77, 34), (0, 34)],
    7: [(0, 0), (28.96, 0), (28.96, 31.14), (0, 31.14)],
    8: [(0, 0), (28.96, 0), (28.96, 34), (20.15, 34), (20.15, 31.88), (20.55, 31.88), (20.55, 31.09), (0, 31.09)],
    9: [(0, 0), (11.65, 0), (11.65, 2.00), (28.96, 2.00), (28.96, 34), (0, 34)],
    10: [(2.30, 1.65), (12.83, 1.65), (12.83, 2.06), (28.96, 2.06), (28.96, 34), (0, 34), (0, 11.61), (2.30, 11.61)],
    11: [(12.07, 0), (28.96, 0), (28.96, 34), (0, 34), (0, 11.61), (2.26, 11.61), (2.26, 2.08), (12.07, 2.08)],
    12: [(0, 0), (28.96, 0), (28.96, 19.13), (26.03, 19.13), (26.03, 31.21), (17.21, 31.21), (17.21, 34), (0, 34)],
    13: [(0, 0), (28.96, 0), (28.96, 19.13), (26.03, 19.13), (26.03, 31.21), (2.93, 31.21), (2.93, 20.22), (0, 20.22)],
    14: [(0, 0), (28.96, 0), (28.96, 34), (15.59, 34), (15.59, 31.85), (16.36, 31.85), (16.36, 31.11), (2.89, 31.11),
         (2.89, 20.22), (0, 20.22)],
}
SLAB_PLANS = {13: [(0, 0), (28.96, 0), (28.96, 31.08), (13.80, 31.08), (13.80, 34), (0, 34)]}  # DAE slab outline (east shelf kept, north cut back)
TB_E_SLOPE = (24.00, 13.92, 1.137)   # (z, v at that z, dv/dz): 41.3 deg sloped underside of the east projection
# crown (DAE): open roof garden behind glass gables; terrace decks one storey apart, set in from the gable line
CROWN_DECK_T = 0.20
CROWN_DECK_INSET = 0.80   # deck starts this far east of where the gable line reaches the deck level
CROWN_COPING = (0.35, 0.12)

# feature stairs behind the tower glass (the diagonal "Z" stairs), measured from the DAE
# (floor index k, side S/N, x of low end and high end relative to that floor's west edge, width)
# (floor index k, side, x where the flight lands on floor k+1 relative to floor k's west edge, width)
# each flight rises one floor at ANG['stairs'] (35.00 deg in the DAE)
TOWER_STAIRS = [(6, 'N', 9.80, 3.10), (8, 'N', 15.22, 2.18), (9, 'S', 6.16, 2.24),
                (11, 'S', 8.74, 2.24), (12, 'N', 12.75, 3.10), (14, 'N', 12.34, 2.13)]
SHAFT_DATUM = -0.328      # DAE shaft floors sit 0.328 m below the 15 ft grid (last lean floor is 4.244 m)
ROOF_SLAB_T = 0.30        # crown roof slab
STAIR_RISER = 0.17

# colours (from the SketchUp materials)
COLORS = {
    'site': (96, 117, 79), 'plaza': (145, 158, 168), 'paving': (107, 119, 114),
    'landscape': (79, 107, 58), 'soil': (63, 56, 43), 'trees': (62, 86, 52),
    'podium': (204, 201, 186), 'podium_dark': (73, 84, 86), 'glass': (150, 178, 183),
    'mullions': (51, 63, 66), 'slabs': (186, 191, 183), 'structure': (196, 186, 160),
    'context': (225, 225, 225), 'accents': (176, 172, 155), 'joints': (95, 100, 100),
}


# =============================================================================
# GEOMETRY HELPERS
# =============================================================================
def P(x, y, z):
    return rg.Point3d(float(x), float(y), float(z))


def ccw(pts):
    a = 0.0
    for i in range(len(pts)):
        x0, y0 = pts[i][0], pts[i][1]
        x1, y1 = pts[(i + 1) % len(pts)][0], pts[(i + 1) % len(pts)][1]
        a += x0 * y1 - x1 * y0
    return list(pts) if a > 0 else list(reversed(pts))


def area2d(pts):
    a = 0.0
    for i in range(len(pts)):
        x0, y0 = pts[i][0], pts[i][1]
        x1, y1 = pts[(i + 1) % len(pts)][0], pts[(i + 1) % len(pts)][1]
        a += x0 * y1 - x1 * y0
    return abs(a) * 0.5


def rect(x0, x1, y0, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def pl_curve(pts3d):
    pl = rg.Polyline()
    for p in pts3d:
        pl.Add(p)
    pl.Add(pts3d[0])
    return pl.ToNurbsCurve()


def solid_from_curve(crv, vec):
    srf = rg.Surface.CreateExtrusion(crv, vec)
    if srf is None:
        return None
    b = srf.ToBrep()
    capped = b.CapPlanarHoles(TOL)
    if capped is not None:
        b = capped
    try:
        b.Faces.SplitKinkyFaces(Rhino.RhinoMath.DefaultAngleTolerance, True)
    except Exception:
        pass
    if b.IsSolid and b.SolidOrientation == rg.BrepSolidOrientation.Inward:
        b.Flip()
    return b


def extrude_poly(pts2d, z0, z1):
    if z1 - z0 < 1e-4 or len(pts2d) < 3:
        return None
    return solid_from_curve(pl_curve([P(x, y, z0) for x, y in pts2d]), rg.Vector3d(0, 0, z1 - z0))


def extrude_xz(prof, y0, y1):
    """profile [(x,z)...] at y0, extruded to y1"""
    return solid_from_curve(pl_curve([P(x, y0, z) for x, z in prof]), rg.Vector3d(0, y1 - y0, 0))


def extrude_yz(prof, x0, x1):
    """profile [(y,z)...] at x0, extruded to x1"""
    return solid_from_curve(pl_curve([P(x0, y, z) for y, z in prof]), rg.Vector3d(x1 - x0, 0, 0))


def box(x0, x1, y0, y1, z0, z1):
    return rg.Box(rg.BoundingBox(min(x0, x1), min(y0, y1), min(z0, z1),
                                 max(x0, x1), max(y0, y1), max(z0, z1))).ToBrep()


def netlist(items, T):
    lst = System.Collections.Generic.List[T]()
    for it in items:
        if it is not None:
            lst.Add(it)
    return lst


def box8(pts):
    lst = System.Collections.Generic.List[rg.Point3d]()
    for p in pts:
        lst.Add(p)
    return rg.Brep.CreateFromBox(lst)


def quad(a, b, c, d):
    return rg.Brep.CreateFromCornerPoints(a, b, c, d, TOL)


def tri(a, b, c):
    return rg.Brep.CreateFromCornerPoints(a, b, c, TOL)


def bar(p0, p1, side, nrm, w, d):
    """rectangular bar between p0 and p1, width w along 'side', depth d along 'nrm'"""
    s = rg.Vector3d(side)
    s.Unitize()
    n = rg.Vector3d(nrm)
    n.Unitize()
    h = s * (w * 0.5)
    dn = n * d
    return box8([p0 - h, p0 + h, p0 + h + dn, p0 - h + dn,
                 p1 - h, p1 + h, p1 + h + dn, p1 - h + dn])


def strut(a, b, size):
    """square strut between two points"""
    p0, p1 = P(*a), P(*b)
    ax = p1 - p0
    side = rg.Vector3d.CrossProduct(ax, ZV)
    if side.Length < 1e-6:
        side = rg.Vector3d(1, 0, 0)
    side.Unitize()
    nrm = rg.Vector3d.CrossProduct(side, ax)
    nrm.Unitize()
    off = nrm * (-size * 0.5)
    return bar(p0 + off, p1 + off, side, nrm, size, size)


def cylinder(x, y, r, z0, z1):
    c = rg.Circle(rg.Plane(P(x, y, z0), ZV), r)
    return rg.Cylinder(c, z1 - z0).ToBrep(True, True)


def poly_minus(outer, holes):
    """2D rectangle/polygon minus rectangles -> list of 2D pts (largest piece)"""
    if not holes:
        return outer
    a = pl_curve([P(x, y, 0) for x, y in outer])
    lst = System.Collections.Generic.List[rg.Curve]()
    for h in holes:
        lst.Add(pl_curve([P(x, y, 0) for x, y in h]))
    res = rg.Curve.CreateBooleanDifference(a, lst, TOL)
    if res is None or len(res) == 0:
        return outer
    best, best_a = None, -1
    for c in res:
        amp = rg.AreaMassProperties.Compute(c)
        ar = amp.Area if amp else 0
        if ar > best_a:
            best, best_a = c, ar
    pts = []
    ok, pl = best.TryGetPolyline()
    if ok:
        pts = [(p.X, p.Y) for p in pl]
    else:
        segs = best.DuplicateSegments()
        pts = [(s.PointAtStart.X, s.PointAtStart.Y) for s in segs]
    if len(pts) > 1 and abs(pts[0][0] - pts[-1][0]) < 1e-6 and abs(pts[0][1] - pts[-1][1]) < 1e-6:
        pts = pts[:-1]
    # drop collinear points
    clean = []
    n = len(pts)
    for i in range(n):
        a0, a1, a2 = pts[i - 1], pts[i], pts[(i + 1) % n]
        cr = (a1[0] - a0[0]) * (a2[1] - a1[1]) - (a1[1] - a0[1]) * (a2[0] - a1[0])
        if abs(cr) > 1e-6:
            clean.append(a1)
    return ccw(clean)


def facade_plates(path, dark_out, accent_out, thickness=0.06):
    """two-tone cladding pattern measured from the SketchUp model: planar polygons per facade
    plane, built as thin plates centred on the plane (half proud of the wall)"""
    if not path or not os.path.exists(path):
        return 'facade pattern file not found: %s' % path
    with open(path, 'r') as f:
        data = json.load(f)
    n_d = n_a = 0
    for e in data:
        o = P(*e['o'])
        u = rg.Vector3d(*e['u'])
        v = rg.Vector3d(*e['v'])
        tgt = dark_out if e['cls'] == 'dark' else accent_out
        for pc in e['polys']:
            crvs = System.Collections.Generic.List[rg.Curve]()
            crvs.Add(pl_curve([o + u * a + v * b for a, b in pc['ext']]))
            for h in pc.get('holes', []):
                crvs.Add(pl_curve([o + u * a + v * b for a, b in h]))
            breps = rg.Brep.CreatePlanarBreps(crvs, TOL)
            if not breps:
                continue
            deep = None
            if e['cls'] == 'dark':
                nrm = rg.Vector3d.CrossProduct(u, v)
                nrm.Unitize()
                for (ax, val, tl, dp) in DEEP_PLATES:
                    if abs(nrm[ax]) > 0.99 and abs(e['o'][ax] - val) < tl:
                        deep = (ax, dp)
            for br in breps:
                if deep:
                    f0 = br.Faces[0]
                    fn = f0.NormalAt(f0.Domain(0).Mid, f0.Domain(1).Mid)
                    dist = -deep[1] if fn[deep[0]] * (1 if e['o'][deep[0]] > 0 else -1) > 0 else deep[1]
                    solid = rg.Brep.CreateFromOffsetFace(f0, dist, TOL, False, True)
                else:
                    solid = rg.Brep.CreateFromOffsetFace(br.Faces[0], thickness * 0.5, TOL, True, True)
                tgt.append(solid if solid is not None else br)
                if e['cls'] == 'dark':
                    n_d += 1
                else:
                    n_a += 1
    return 'facade pattern: %d dark bands, %d accent panels' % (n_d, n_a)


def pl_brep(pts3d):
    br = rg.Brep.CreatePlanarBreps(pl_curve(pts3d), TOL)
    return br[0] if br else None


def _clip_line(poly, axis, c):
    """intervals where the line (x = c if axis == 0, z = c if axis == 1) lies inside a 2D polygon"""
    hits = []
    n = len(poly)
    for i in range(n):
        p, q = poly[i], poly[(i + 1) % n]
        a, b = p[axis], q[axis]
        if (a - c) * (b - c) < 0 or (a == c and b != c):
            t = (c - a) / (b - a)
            hits.append(p[1 - axis] + t * (q[1 - axis] - p[1 - axis]))
    hits.sort()
    return [(hits[i], hits[i + 1]) for i in range(0, len(hits) - 1, 2)]


def opening_glass(poly, y, ny, mx0, module, transoms_z, mw, md, glass_out, mull_out):
    """glass pane + mullions/transoms clipped to a glazed opening given as (x, z) polygon on plane y"""
    g = pl_brep([P(x, y, z) for x, z in poly])
    if g:
        glass_out.append(g)
    nv = rg.Vector3d(0, ny, 0)
    xs = [q[0] for q in poly]
    k = math.ceil((min(xs) - mx0) / module)
    while mx0 + k * module < max(xs):
        x = mx0 + k * module
        for z0, z1 in _clip_line(poly, 0, x):
            if z1 - z0 > 0.05:
                mull_out.append(bar(P(x, y, z0), P(x, y, z1), rg.Vector3d(1, 0, 0), nv, mw, md))
        k += 1
    for zt in transoms_z:
        for x0, x1 in _clip_line(poly, 1, zt):
            if x1 - x0 > 0.05:
                mull_out.append(bar(P(x0, y, zt), P(x1, y, zt), ZV, nv, mw, md * 0.6))


def panel_joints(breps, pw, ph, out):
    """cladding joint grid on the walls of the podium solids: horizontal joints every ph,
    vertical joints every pw, both on a world-aligned grid so panels line up round corners"""
    o = P(0, 0, 0)
    for b in breps:
        if b is None:
            continue
        for f in b.Faces:
            ok, pl = f.TryGetPlane(0.01)
            if not ok:
                continue
            n = pl.Normal
            if abs(n.Z) > 0.95:          # roofs and soffits: no joints
                continue
            fb = f.DuplicateFace(False)
            if fb is None:
                continue
            if ph > 0.1:
                out.extend(rg.Brep.CreateContourCurves(fb, o, P(0, 0, ph * 200), ph) or [])
            hdir = rg.Vector3d(n.Y, -n.X, 0)
            if pw > 0.1 and hdir.Unitize():
                out.extend(rg.Brep.CreateContourCurves(fb, o - hdir * (pw * 400), o + hdir * (pw * 400), pw) or [])


def stair(p_low, p_high, width_dir, width, riser, out, slab=0.35):
    """straight stair flight: inclined stringer slab + treads"""
    w = rg.Vector3d(width_dir)
    w.Unitize()
    w = w * width
    run = rg.Vector3d(p_high.X - p_low.X, p_high.Y - p_low.Y, 0)
    rise = p_high.Z - p_low.Z
    n = max(2, int(round(rise / riser)))
    dz = ZV * slab
    out.append(box8([p_low - dz, p_low - dz + w, p_high - dz + w, p_high - dz,
                     p_low, p_low + w, p_high + w, p_high]))
    for i in range(n):
        a = p_low + run * (i / float(n)) + ZV * (rise * i / float(n))
        b = p_low + run * ((i + 1) / float(n)) + ZV * (rise * i / float(n))
        h = ZV * (rise / float(n))
        out.append(box8([a, a + w, b + w, b, a + h, a + w + h, b + w + h, b + h]))


# =============================================================================
# CURTAIN WALL
# =============================================================================
class Facade(object):
    def __init__(self, glass, mullions, walls, mw, md, wall_t=0.30):
        self.glass, self.mullions, self.walls = glass, mullions, walls
        self.mw, self.md, self.wall_t = mw, md, wall_t

    def band(self, bot, top, kinds, module, transoms=0, anchor=None, major_every=2):
        """bot / top: CCW lists of Point3d (same count). kinds: one char per edge
        g = glass + mullions + transoms, s = solid wall, n = nothing"""
        n = len(bot)
        for i in range(n):
            k = kinds[i] if i < len(kinds) else 'g'
            if k == 'n':
                continue
            b0, b1, t0, t1 = bot[i], bot[(i + 1) % n], top[i], top[(i + 1) % n]
            if b0.DistanceTo(b1) < 0.02 and t0.DistanceTo(t1) < 0.02:
                continue
            U = rg.Vector3d(b1.X - b0.X, b1.Y - b0.Y, 0)
            if U.Length < 1e-6:
                U = rg.Vector3d(t1.X - t0.X, t1.Y - t0.Y, 0)
            U.Unitize()
            out_h = rg.Vector3d(U.Y, -U.X, 0)            # outward for CCW polygons
            edge = (b1 - b0) if b0.DistanceTo(b1) > 0.02 else (t1 - t0)
            vup = (t0 - b0) if b0.DistanceTo(t0) > 1e-3 else (t1 - b1)
            nf = rg.Vector3d.CrossProduct(edge, vup)
            if not nf.Unitize():
                nf = rg.Vector3d(out_h)
            if nf * out_h < 0:
                nf.Reverse()
            if k == 's':
                inw = nf * (-self.wall_t)
                self.walls.append(box8([b0, b1, b1 + inw, b0 + inw, t0, t1, t1 + inw, t0 + inw]))
                continue
            if b0.DistanceTo(t0) < 1e-3:
                g = tri(b0, b1, t1)
            elif b1.DistanceTo(t1) < 1e-3:
                g = tri(b0, b1, t0)
            else:
                g = quad(b0, b1, t1, t0)
            if g:
                self.glass.append(g)
            vertical = abs(nf.Z) < 1e-3
            if vertical:
                self._vertical(b0, b1, t0, t1, U, nf, module, transoms, anchor, major_every)
            else:
                self._inclined(b0, b1, t0, t1, U, nf, module, transoms, anchor, major_every)

    def _stations(self, umin, umax, g0, module):
        st = [umin, umax]
        if module > 0.1:
            k = math.ceil((umin + g0) / module - 1e-6)
            while True:
                u = k * module - g0
                if u >= umax - 0.05:
                    break
                if u > umin + 0.05:
                    st.append(u)
                k += 1
        return sorted(set([round(s, 4) for s in st]))

    def _vertical(self, b0, b1, t0, t1, U, nf, module, transoms, anchor, major_every):
        o = b0

        def uz(p):
            return ((p - o) * U, p.Z)

        poly = [uz(b0), uz(b1), uz(t1), uz(t0)]
        us = [q[0] for q in poly]
        umin, umax = min(us), max(us)
        a = anchor if anchor is not None else o
        g0 = (rg.Vector3d(o.X - a.X, o.Y - a.Y, 0)) * U

        def at(u, z):
            return rg.Point3d(o.X + U.X * u, o.Y + U.Y * u, z)

        def zrange(c):
            zs = []
            for j in range(4):
                p, q = poly[j], poly[(j + 1) % 4]
                if abs(p[0] - q[0]) < 1e-9:
                    if abs(p[0] - c) < 1e-4:
                        zs += [p[1], q[1]]
                    continue
                if (p[0] - c) * (q[0] - c) <= 0:
                    t = (c - p[0]) / (q[0] - p[0])
                    zs.append(p[1] + t * (q[1] - p[1]))
            return (min(zs), max(zs)) if len(zs) >= 2 else None

        def urange(z):
            ux = []
            for j in range(4):
                p, q = poly[j], poly[(j + 1) % 4]
                if abs(p[1] - q[1]) < 1e-9:
                    if abs(p[1] - z) < 1e-4:
                        ux += [p[0], q[0]]
                    continue
                if (p[1] - z) * (q[1] - z) <= 0:
                    t = (z - p[1]) / (q[1] - p[1])
                    ux.append(p[0] + t * (q[0] - p[0]))
            return (min(ux), max(ux)) if len(ux) >= 2 else None

        for c in self._stations(umin, umax, g0, module)[:-1] if umax - umin > 0.05 else []:
            r = zrange(min(max(c, umin + 1e-4), umax - 1e-4))
            if r is None or r[1] - r[0] < 0.05:
                continue
            idx = int(round((c + g0) / module)) if module > 0.1 else 0
            depth = self.md if (major_every <= 1 or idx % major_every == 0) else self.md * 0.4
            m = bar(at(c, r[0]), at(c, r[1]), U, nf, self.mw, depth)
            if m:
                self.mullions.append(m)
        if transoms > 1:
            zb = min(b0.Z, b1.Z)
            zt = max(t0.Z, t1.Z)
            for j in range(1, transoms):
                z = zb + (zt - zb) * j / float(transoms)
                r = urange(z)
                if r is None or r[1] - r[0] < 0.05:
                    continue
                p0, p1 = at(r[0], z), at(r[1], z)
                m = box8([p0 - ZV * (self.mw * 0.5), p1 - ZV * (self.mw * 0.5), p1 - ZV * (self.mw * 0.5) + nf * (self.md * 0.4),
                          p0 - ZV * (self.mw * 0.5) + nf * (self.md * 0.4),
                          p0 + ZV * (self.mw * 0.5), p1 + ZV * (self.mw * 0.5), p1 + ZV * (self.mw * 0.5) + nf * (self.md * 0.4),
                          p0 + ZV * (self.mw * 0.5) + nf * (self.md * 0.4)])
                if m:
                    self.mullions.append(m)

    def _inclined(self, b0, b1, t0, t1, U, nf, module, transoms, anchor, major_every):
        L = b0.DistanceTo(b1)
        a = anchor if anchor is not None else b0
        g0 = rg.Vector3d(b0.X - a.X, b0.Y - a.Y, 0) * U
        for c in self._stations(0.0, L, g0, module)[:-1]:
            s = c / L
            pb = b0 + (b1 - b0) * s
            pt = t0 + (t1 - t0) * s
            idx = int(round((c + g0) / module)) if module > 0.1 else 0
            depth = self.md if (major_every <= 1 or idx % major_every == 0) else self.md * 0.4
            m = bar(pb, pt, U, nf, self.mw, depth)
            if m:
                self.mullions.append(m)
        for j in range(1, max(transoms, 1)):
            f = j / float(transoms)
            p0 = b0 + (t0 - b0) * f
            p1 = b1 + (t1 - b1) * f
            up = rg.Vector3d.CrossProduct(nf, U)
            m = bar(p0, p1, up, nf, self.mw, self.md * 0.4)
            if m:
                self.mullions.append(m)


# =============================================================================
# BAKE
# =============================================================================
def bake(groups, root):
    doc = Rhino.RhinoDoc.ActiveDoc
    if doc is None:
        return 'no active Rhino document'

    def ensure_layer(name, parent_id, rgb, alpha=255):
        path = name if parent_id is None else root + '::' + name
        idx = doc.Layers.FindByFullPath(path, -1)
        if idx < 0:
            lay = Rhino.DocObjects.Layer()
            lay.Name = name
            if parent_id is not None:
                lay.ParentLayerId = parent_id
            lay.Color = System.Drawing.Color.FromArgb(rgb[0], rgb[1], rgb[2])
            idx = doc.Layers.Add(lay)
        lay = doc.Layers[idx]
        mat = Rhino.DocObjects.Material()
        mat.Name = 'DAAD51_' + name
        mat.DiffuseColor = System.Drawing.Color.FromArgb(rgb[0], rgb[1], rgb[2])
        if alpha < 255:
            mat.Transparency = 1.0 - alpha / 255.0
            mat.Reflectivity = 0.35
        mi = doc.Materials.Find(mat.Name, True)
        if mi < 0:
            mi = doc.Materials.Add(mat)
        else:
            doc.Materials.Modify(mat, mi, True)
        lay.RenderMaterialIndex = mi
        lay.CommitChanges()
        return idx

    ridx = ensure_layer(root, None, (0, 0, 0))
    rid = doc.Layers[ridx].Id
    n = 0
    for name, geos in groups:
        rgb = COLORS.get(name, (200, 200, 200))
        li = ensure_layer(name, rid, rgb, 110 if name == 'glass' else 255)
        for o in doc.Objects.FindByLayer(doc.Layers[li]) or []:
            doc.Objects.Delete(o, True)
        att = Rhino.DocObjects.ObjectAttributes()
        att.LayerIndex = li
        for g in geos:
            if g is None:
                continue
            if isinstance(g, rg.Brep):
                doc.Objects.AddBrep(g, att)
            else:
                doc.Objects.Add(g, att)
            n += 1
    doc.Views.Redraw()
    return 'baked %d objects to layer "%s"' % (n, root)


# =============================================================================
# BUILD
# =============================================================================
def build(floor_h, slab_t, base_floors, lean_floors, lean_shift, shaft_floors, crown_angle, tower_w, tower_d, mull_tower, mull_podium, mull_w, mull_d, transoms, cantilever, show_context, context_path, bake_now, facade_detail, panel_w, panel_h):

    def dv(v, d):
        return d if v is None else v

    floor_h = float(dv(floor_h, 4.572))
    slab_t = float(dv(slab_t, 0.80))
    base_floors = int(dv(base_floors, 6))
    lean_floors = int(dv(lean_floors, 4))
    lean_shift = float(dv(lean_shift, 3.048))
    shaft_floors = int(dv(shaft_floors, 8))
    crown_angle = float(dv(crown_angle, 25.005))
    tower_w = float(dv(tower_w, 28.96))
    tower_d = float(dv(tower_d, 34.0))
    mull_tower = float(dv(mull_tower, 1.80))
    mull_podium = float(dv(mull_podium, 2.40))
    mull_w = float(dv(mull_w, 0.08))
    mull_d = float(dv(mull_d, 0.35))
    transoms = int(dv(transoms, 3))
    cantilever = float(dv(cantilever, GAL_TIP))
    show_context = bool(dv(show_context, True))
    bake_now = bool(dv(bake_now, False))
    facade_detail = bool(dv(facade_detail, True))
    panel_w = float(dv(panel_w, 2.4))
    panel_h = float(dv(panel_h, 1.2))

    site, landscape, podium, podium_dark = [], [], [], []
    glass, mullions, slabs, structure, context = [], [], [], [], []
    paving, accents, joints = [], [], []
    walls = podium
    fac = Facade(glass, mullions, walls, mull_w, mull_d)
    fac_pod = Facade(glass, mullions, walls, mull_w, mull_d * 0.6)

    def add(lst, g):
        if g is not None:
            lst.append(g)

    # ------------------------------------------------------------ SITE
    add(site, extrude_poly(ccw(SITE), GROUND_Z - 0.30, GROUND_Z))
    add(paving, extrude_poly(ccw(PLAZA), GROUND_Z, GROUND_Z + 0.30))
    add(paving, extrude_poly(ccw(PAVING), GROUND_Z, GROUND_Z + 0.20))

    # ------------------------------------------------------------ COURTYARD
    cx0, cx1, cy0, cy1 = COURT
    add(site, box(cx0, cx1, cy0, cy1, 0.0, GROUND_Z))
    ring_o = rect(cx0 + 0.5, cx1 - 0.5, cy0 + 0.5, cy1 - 0.5)
    ring_i = rect(cx0 + 3.5, cx1 - 3.5, cy0 + 3.5, cy1 - 3.5)
    soil = extrude_poly(ring_o, GROUND_Z, GROUND_Z + 0.45)
    cut = extrude_poly(ring_i, GROUND_Z - 1, GROUND_Z + 2)
    if soil and cut:
        d = rg.Brep.CreateBooleanDifference(soil, cut, TOL)
        if d:
            landscape.extend(d)
    add(landscape, extrude_poly(rect(cx0 + 3.5, cx1 - 3.5, cy0 + 3.5, cy1 - 3.5), GROUND_Z, GROUND_Z + 0.05))
    add(paving, extrude_poly(rect(cx0 + 5.0, cx1 - 5.0, cy0 + 5.0, cy1 - 5.0), GROUND_Z, GROUND_Z + 0.08))
    trees = []
    for (x, y) in COURT_TREES:
        add(structure, cylinder(x, y, 0.18, GROUND_Z, GROUND_Z + 3.2))
        add(trees, rg.Sphere(P(x, y, GROUND_Z + 4.6), 2.1).ToBrep())
    for (x, y) in STREET_PLANTERS:
        add(landscape, box(x - 2.5, x + 2.5, y - 0.7, y + 0.7, GROUND_Z, GROUND_Z + 0.5))
        add(structure, cylinder(x, y, 0.18, GROUND_Z + 0.5, GROUND_Z + 2.6))
        add(trees, rg.Sphere(P(x, y, GROUND_Z + 3.8), 1.9).ToBrep())
    landscape.extend(trees)

    # ------------------------------------------------------------ GROUND FLOOR PLATE
    add(slabs, extrude_poly(ccw(GF_SLAB), GF_Z[0], GF_Z[1]))

    # ------------------------------------------------------------ NORTH HALL
    bot = [P(x, y, N_LOW_Z[0]) for x, y in N_LOW_BOT]
    top = [P(x, y, N_LOW_Z[1]) for x, y in N_LOW_TOP]
    fac_pod.band(bot, top, 'ggss', mull_podium, transoms=3, anchor=P(cx0, cy0, 0), major_every=1)
    x0, x1, y0, y1, z0, z1 = N_UP
    yn_, na, nb = N_UP_NOTCH
    add(podium, box(x0, x1, y0, yn_, z0, z1))
    add(podium, extrude_xz([(x0, z0), (na * z0 + nb, z0), (na * z1 + nb, z1), (x0, z1)], yn_, y1))

    # ------------------------------------------------------------ SOUTH GALLERY (cantilever)
    gy0, gy1 = GAL_Y
    tip = min(cantilever, 40.0)
    nose_run = run_of(GAL_TOP - GAL_BOT, ANG['gallery_nose'])
    gx0 = tip + nose_run                                   # nose meets the gallery underside

    def nose_x(z):
        return tip + (GAL_TOP - z) / math.tan(math.radians(ANG['gallery_nose']))
    tex, tez_top, tez_bot = TAIL_END
    t_top_x = tex - run_of(GAL_TOP - tez_top, ANG['tail_top'])
    t_bot_x = tex - run_of(GAL_BOT - tez_bot, ANG['tail_soffit'])
    body = [(gx0, GAL_TOP), (t_top_x, GAL_TOP), (tex, tez_top), (tex, tez_bot), (t_bot_x, GAL_BOT), (gx0, GAL_BOT)]
    gal = extrude_xz(body, gy0, gy1)
    # glazed openings (exact DAE outlines) cut into the side walls
    nw0, nw1, nwx = GAL_OPEN_NW
    open_nw = [(max(nose_x(nw0), gx0), nw0), (max(nose_x(nw1), gx0), nw1), (nwx, nw1), (nwx, nw0)]
    cutters = [extrude_xz(GAL_OPEN_S, gy0 - 1.0, gy0 + GAL_RECESS),
]
    if gal:
        res = rg.Brep.CreateBooleanDifference(netlist([gal], rg.Brep), netlist(cutters, rg.Brep), TOL)
        if res and len(res) > 0:
            podium.extend(res)
        else:
            podium.append(gal)
    for poly, yg, ny in ((GAL_OPEN_S, gy0 + GAL_RECESS, -1.0), (GAL_OPEN_N, gy1 + GAL_N_PROUD, 1.0),
                         (open_nw, gy1 + GAL_N_PROUD, 1.0)):
        opening_glass(poly, yg, ny, GAL_MULL_X0, mull_tower, [GAL_TRANSOM_Z], mull_w, mull_d * 0.6, glass, mullions)
    # glazed nose: sloped glass face, north side glazed above the NW opening sill, south side clad
    a0, a1 = P(tip, gy0, GAL_TOP), P(tip, gy1, GAL_TOP)
    b0, b1 = P(gx0, gy0, GAL_BOT), P(gx0, gy1, GAL_BOT)
    add(glass, quad(a0, a1, b1, b0))
    nn = rg.Vector3d.CrossProduct(a1 - a0, b0 - a0)
    nn.Unitize()
    if nn.X > 0:
        nn.Reverse()
    yy = gy0
    while yy <= gy1 + 1e-6:
        add(mullions, bar(P(tip, yy, GAL_TOP), P(gx0, yy, GAL_BOT), rg.Vector3d(0, 1, 0), nn, mull_w, mull_d * 0.6))
        yy += mull_tower
    xs_sill = nose_x(nw0)
    add(glass, pl_brep([P(tip, gy1, GAL_TOP), P(gx0, gy1, GAL_TOP), P(gx0, gy1, nw0), P(xs_sill, gy1, nw0)]))
    add(podium_dark, extrude_xz([(xs_sill, nw0), (gx0, nw0), (gx0, GAL_BOT)], gy1 - 0.10, gy1))
    add(podium_dark, extrude_xz([(tip, GAL_TOP), (gx0, GAL_TOP), (gx0, GAL_BOT)], gy0, gy0 + 0.10))
    add(podium_dark, box(tip, gx0, gy0, gy1, GAL_TOP - 0.40, GAL_TOP))
    for (fz, fx) in GAL_FLOORS:
        add(slabs, box(max(nose_x(fz), fx), gx0, gy0, gy1, fz, fz + 0.20))
    # sloped glass tail roof (same angle as the tail top)
    s0, s1 = P(t_top_x, gy0, GAL_TOP + 0.03), P(t_top_x, gy1, GAL_TOP + 0.03)
    e0, e1 = P(tex, gy0, tez_top + 0.03), P(tex, gy1, tez_top + 0.03)
    add(glass, quad(s0, s1, e1, e0))
    yy = gy0
    while yy <= gy1 + 1e-6:
        add(mullions, bar(P(t_top_x, yy, GAL_TOP), P(tex, yy, tez_top), rg.Vector3d(0, 1, 0), ZV, mull_w, mull_d * 0.5))
        yy += mull_tower
    # glass lift core + columns under the cantilever
    lx0, lx1, ly0, ly1, lz0, lz1 = LIFT_CORE
    lb = [P(x, y, lz0) for x, y in rect(lx0, lx1, ly0, ly1)]
    lt = [P(x, y, lz1) for x, y in rect(lx0, lx1, ly0, ly1)]
    fac_pod.band(lb, lt, 'gggg', mull_tower, transoms=4, anchor=P(lx0, ly0, 0), major_every=1)
    for (x, y) in LIFT_COLS:
        add(podium_dark, cylinder(x, y, 0.61, GROUND_Z + 0.2, GAL_BOT))

    # ------------------------------------------------------------ RAMPED BRIDGE
    add(podium, extrude_yz(BRIDGE_YZ, BRIDGE_X[0], BRIDGE_X[1]))

    # NW glazed atrium (in front of the leaning wall) and the north screen wall
    def wall_x(z):          # x of the leaning west wall face at height z
        return N_WALL_TOP_X + (N_LOW_Z[1] - z) / math.tan(math.radians(ANG['north_wall']))
    gx, gfx = NW_GLASS_X, NW_GF_X
    ys, yr0, yr1, yn = NW_Y
    zg, zm, zt_ = NW_Z
    z_meet = N_LOW_Z[1] - (gx - N_WALL_TOP_X) * math.tan(math.radians(ANG['north_wall']))
    for q in ([P(gx, yr1, zg), P(gx, yn, zg), P(gx, yn, zt_), P(gx, yr1, zt_)],
              [P(gx, ys, zm), P(gx, yr1, zm), P(gx, yr1, zt_), P(gx, ys, zt_)],
              [P(gfx, yr0, zg), P(gfx, yr1, zg), P(gfx, yr1, zm), P(gfx, yr0, zm)],
              [P(gx, yn, zg), P(wall_x(N_LOW_Z[0]), yn, zg), P(wall_x(N_LOW_Z[0]), yn, N_LOW_Z[0]), P(gx, yn, z_meet)],
              [P(gx, ys, zm), P(wall_x(zm), ys, zm), P(gx, ys, z_meet)]):
        add(glass, pl_brep(q))
    add(slabs, box(gx - 0.05, wall_x(zm), ys, yr1, zm - 0.12, zm))
    for yf in NW_FINS:
        add(mullions, box(gx - 0.34, gx, yf - 0.03, yf + 0.03, zg, N_UP[4]))
    add(podium, box(*N_SCREEN))
    add(slabs, box(*N_SCREEN_ROOF))
    add(podium, box(*N_SCREEN_END))
    add(podium, box(*NW_NORTH_WALL))
    ysg = NW_SOUTH_GLASS_Y
    add(glass, pl_brep([P(gx, ysg, zg), P(wall_x(N_LOW_Z[0]), ysg, zg), P(wall_x(N_LOW_Z[0]), ysg, N_LOW_Z[0]),
                        P(wall_x(zm), ysg, zm), P(gx, ysg, zm)]))
    # bridge parapets
    bz0, bz1, bt, by0, by1 = BRIDGE_PARAPET
    bx0, bx1 = BRIDGE_X
    add(podium, box(bx0, bx0 + bt, by0, by1, bz0, bz1))
    add(podium, box(bx1 - bt, bx1, by0, by1, bz0, bz1))
    add(podium, box(bx0, bx1, by0, by0 + bt, bz0, bz1))

    # ------------------------------------------------------------ EAST BLOCK + LOBBY + PORTICO
    ex0, ex1, ey0, ey1, ez0, ez1 = E_BLOCK
    b_bot, b_top, b_west = E_BAND
    add(podium, extrude_xz([(ex0, b_west), (E_BAND_X1, b_top), (E_FACE_X, b_top), (E_FACE_X, ez1 - 0.5), (ex0, ez1 - 0.5)], ey0, ey1))
    add(podium_dark, extrude_xz([(ex0 - 0.05, b_bot), (E_FACE_X + 0.05, b_bot), (E_FACE_X + 0.05, b_top), (E_BAND_X1, b_top),
                                 (ex0 - 0.05, b_west - 0.05 * math.tan(math.radians(ANG['east_band_chamfer'])))],
                                ey0 - 0.05, ey1 + 0.05))
    add(podium_dark, box(ex0 - 0.05, E_FACE_X + 0.05, ey0 - 0.05, ey1 + 0.05, ez1 - 0.5, ez1))
    add(podium, box(*E_WEST_UPSTAND))
    add(podium, extrude_yz(E_WEDGE, ex0, ex1))
    px0, px1, py0, py1, pz0, pz1 = PLINTH_NE
    add(podium, box(px0, px1, py0, py1, pz0, pz1))
    add(podium_dark, box(px0 - 0.05, px1 + 0.05, py0 - 0.05, py1 + 0.05, pz1 - 0.25, pz1))
    lb = [P(x, y, LOBBY_Z[0]) for x, y in ccw(LOBBY)]
    lt = [P(x, y, LOBBY_Z[1]) for x, y in ccw(LOBBY)]
    fac_pod.band(lb, lt, LOBBY_KINDS, mull_podium, transoms=2, anchor=P(TB_X0, TB_Y0, 0), major_every=1)
    for a, b in PORTICO_STRUTS:
        add(structure, strut(a, b, 0.70))
    for (x, y) in PORTICO_COLS:
        add(structure, cylinder(x, y, 0.45, GROUND_Z + 0.2, ez0))

    # ------------------------------------------------------------ TOWER
    n_tower = base_floors + lean_floors + shaft_floors
    levels = [LEVEL0 + k * floor_h + (SHAFT_DATUM if k >= base_floors + lean_floors else 0.0)
              for k in range(n_tower + 6)]
    lean_tan = lean_shift / floor_h                    # horizontal shift per metre of height
    z_l0 = levels[base_floors]
    z_l1 = z_l0 + lean_floors * floor_h                # lean plane reaches the shaft face here

    def lean_x(z):
        return TB_X0 - (min(max(z, z_l0), z_l1) - z_l0) * lean_tan
    anchor_base = P(TB_X0, TB_Y0, 0)
    gfa = 0.0

    def base_rect(k):
        dx0, dx1, dy0, dy1 = BASE_INSETS.get(k, (0, 0, 0, 0))
        return rect(TB_X0 + dx0, TB_X0 + tower_w - dx1, TB_Y0 + dy0, TB_Y0 + tower_d - dy1)

    sw, sd = tower_w / 28.96, tower_d / 34.0

    def slab_pts(k, z, xw):
        # floor k's slab: the union of the glass lines of floor k-1 and floor k (no exposed terraces)
        full = ccw(rect(xw, xw + tower_w, TB_Y0, TB_Y0 + tower_d))
        if k in SLAB_PLANS:
            return ccw([(xw + u * sw, TB_Y0 + v * sd) for u, v in SLAB_PLANS[k]])
        if (k not in TOWER_PLANS and k - 1 not in TOWER_PLANS) or k - 1 < 0:
            return full
        crvs = []
        for kk in (k - 1, k):
            pts = plan_pts(kk, z, xw) if kk in TOWER_PLANS else full
            crvs.append(pl_curve([P(x, y, z) for x, y in pts]))
        u = rg.Curve.CreateBooleanUnion(crvs, TOL)
        if not u:
            return full
        c = max(u, key=lambda cc: rg.AreaMassProperties.Compute(cc).Area)
        ok, pl = c.TryGetPolyline()
        if not ok:
            return full
        pts = [(q.X, q.Y) for q in pl]
        if len(pts) > 1 and abs(pts[0][0] - pts[-1][0]) < 1e-6 and abs(pts[0][1] - pts[-1][1]) < 1e-6:
            pts = pts[:-1]
        return ccw(pts)

    def plan_pts(k, z, xw):
        out = []
        for (u, v) in TOWER_PLANS[k]:
            if v == 'E':
                v = min(max(TB_E_SLOPE[1] + (z - TB_E_SLOPE[0]) * TB_E_SLOPE[2], 2.61), 32.75)
            out.append((xw + u * sw, TB_Y0 + v * sd))
        return out

    # glazed base
    for k in range(base_floors):
        pts = ccw(base_rect(k))
        zb = levels[k]
        add(slabs, extrude_poly(pts, zb, zb + 0.30))
        gfa += area2d(pts)
        if k in TOWER_PLANS:
            b2, t2 = plan_pts(k, zb + 0.30, TB_X0), plan_pts(k, levels[k + 1], TB_X0)
        else:
            b2, t2 = pts, pts
        b = [P(x, y, zb + 0.30) for x, y in b2]
        t = [P(x, y, levels[k + 1]) for x, y in t2]
        fac.band(b, t, 'g' * len(b), mull_tower, transoms, anchor_base)
    # transfer slab
    zt = levels[base_floors]
    add(slabs, extrude_poly(ccw(base_rect(-1)), zt, zt + slab_t))

    # leaning section: one continuous plane at atan(lean_shift / floor_h) from vertical
    y0, y1 = TB_Y0, TB_Y0 + tower_d
    for j in range(lean_floors):
        k = base_floors + j
        za = levels[k]
        zg0 = za + slab_t                                   # glass starts on the slab
        zg1 = levels[k + 1] if j < lean_floors - 1 else z_l1
        xa, xs, xb = lean_x(za), lean_x(zg0), lean_x(zg1)
        if j > 0:
            sl = extrude_poly(slab_pts(k, za, xa), za, za + slab_t)
            if sl is not None:
                sl.Transform(rg.Transform.Shear(rg.Plane(P(0, 0, za), ZV), rg.Vector3d(1, 0, 0), rg.Vector3d(0, 1, 0),
                                                rg.Vector3d(-lean_tan, 0, 1)))
                add(slabs, sl)
        gfa += tower_w * tower_d
        if k in TOWER_PLANS:
            b = [P(x, yv, zg0) for x, yv in plan_pts(k, zg0, xs)]
            t = [P(x, yv, zg1) for x, yv in plan_pts(k, zg1, xb)]
        else:
            b = [P(xs, y0, zg0), P(xs + tower_w, y0, zg0), P(xs + tower_w, y1, zg0), P(xs, y1, zg0)]
            t = [P(xb, y0, zg1), P(xb + tower_w, y0, zg1), P(xb + tower_w, y1, zg1), P(xb, y1, zg1)]
        fac.band(b, t, 'g' * len(b), mull_tower, transoms, anchor_base)

    # vertical shaft with sky-terrace voids
    sx0 = TB_X0 - lean_shift * lean_floors
    sx1 = sx0 + tower_w
    anchor_shaft = P(sx0, y0, 0)
    for s in range(shaft_floors):
        k = base_floors + lean_floors + s
        z0, z1 = levels[k], levels[k + 1]
        full = ccw(rect(sx0, sx1, y0, y1))
        pts = plan_pts(k, z0, sx0) if k in TOWER_PLANS else full
        add(slabs, extrude_poly(slab_pts(k, z0, sx0), z0, z0 + slab_t))
        gfa += area2d(full)
        b = [P(x, yv, z0 + slab_t) for x, yv in pts]
        t = [P(x, yv, z1) for x, yv in pts]
        fac.band(b, t, 'g' * len(pts), mull_tower, transoms, anchor_shaft)

    # crown (DAE): roof slab over the top floor, then an open roof garden: glass gables on the S and N
    # faces whose top edge rises at crown_angle from the west edge, a full-height glass wall on the
    # east, and terrace decks one storey apart, each set in from the gable line
    zr = levels[n_tower]
    add(slabs, extrude_poly(ccw(rect(sx0, sx1, y0, y1)), zr, zr + ROOF_SLAB_T))
    tan_c = math.tan(math.radians(max(crown_angle, 1.0)))
    zc0 = zr + ROOF_SLAB_T
    ztop = zc0 + tower_w * tan_c                            # gable top at the east edge
    cw, ch = CROWN_COPING
    zg_e = ztop - ch
    xg0 = sx0 + 0.05
    cb = [P(xg0, y0, zc0), P(sx1, y0, zc0), P(sx1, y1, zc0), P(xg0, y1, zc0)]
    ct = [P(xg0, y0, zc0 + 0.05 * tan_c), P(sx1, y0, zg_e), P(sx1, y1, zg_e), P(xg0, y1, zc0 + 0.05 * tan_c)]
    fac.band(cb, ct, 'gggn', mull_tower, 0, anchor_shaft)
    # copings on the sloped gable tops and the east wall head
    for yc in (y0, y1):
        q0, q1 = P(sx0, yc - cw / 2, zc0), P(sx1, yc - cw / 2, ztop - ch)
        q2, q3 = P(sx1, yc + cw / 2, ztop - ch), P(sx0, yc + cw / 2, zc0)
        add(slabs, box8([q0, q1, q2, q3, q0 + ZV * ch, q1 + ZV * ch, q2 + ZV * ch, q3 + ZV * ch]))
    add(slabs, box(sx1 - cw / 2, sx1 + cw / 2, y0, y1, ztop - ch, ztop))
    # terrace decks
    kk = n_tower + 1
    n_deck = 0
    while kk < len(levels):
        zz = levels[kk]
        xd = sx0 + (zz - zc0) / tan_c + CROWN_DECK_INSET
        if zz > ztop - 1.0 or sx1 - xd < 2.0:
            break
        add(slabs, extrude_poly(ccw(rect(xd, sx1, y0, y1)), zz, zz + CROWN_DECK_T))
        n_deck += 1
        kk += 1

    # feature stairs behind the glass
    def floor_x0(k):
        if k <= base_floors:
            return TB_X0
        return TB_X0 - lean_shift * min(k - base_floors, lean_floors)
    n_st = 0
    for (k, side, uh, wd) in TOWER_STAIRS:
        if k + 1 > n_tower:
            continue
        x0k = floor_x0(k)
        za = levels[k] + slab_t
        zb_ = levels[k + 1] + slab_t
        x_hi = x0k + uh
        x_lo = x_hi + run_of(zb_ - za, ANG['stairs'])
        if side == 'S':
            ya, wdir = y0 - 0.05, rg.Vector3d(0, 1, 0)
        else:
            ya, wdir = y1 + 0.05, rg.Vector3d(0, -1, 0)
        stair(P(x_lo, ya, za), P(x_hi, ya, zb_), wdir, wd, STAIR_RISER, slabs)
        n_st += 1

    # core
    c0, c1, c2, c3 = CORE
    add(structure, box(c0, c1, c2, c3, GF_Z[0], min(levels[n_tower + 1] + 0.23, ztop - 1.0)))

    # ------------------------------------------------------------ FACADE PATTERN (podium cladding)
    fac_note = 'facade pattern off'
    if facade_detail:
        base_dir = ''
        if context_path:
            base_dir = os.path.dirname(context_path)
        else:
            try:
                base_dir = os.path.dirname(Grasshopper.Instances.ActiveCanvas.Document.FilePath)
            except Exception:
                base_dir = ''
        fac_note = facade_plates(os.path.join(base_dir, 'DAAD_5-1_facade.json'), podium_dark, accents)
        panel_joints(podium, panel_w, panel_h, joints)
        fac_note += ', %d joint lines (%.2f x %.2f m panels)' % (len(joints), panel_w, panel_h)

    # ------------------------------------------------------------ CONTEXT
    ctx_note = 'context off'
    if show_context:
        path = context_path
        if not path:
            try:
                here = os.path.dirname(Grasshopper.Instances.ActiveCanvas.Document.FilePath)
                path = os.path.join(here, 'DAAD_5-1_context.json')
            except Exception:
                path = ''
        if path and os.path.exists(path):
            with open(path, 'r') as f:
                ctx = json.load(f)
            for b in ctx.get('buildings', []):
                if b['z'] - GROUND_Z > 0.5:
                    add(context, extrude_poly(ccw(b['pts']), GROUND_Z - 0.4, b['z']))
            for key, zz in (('ground', 2.95), ('roads', 3.00)):
                for g in ctx.get(key, []):
                    crv = pl_curve([P(x, y, zz) for x, y in ccw(g['ext'])])
                    br = rg.Brep.CreatePlanarBreps(crv, TOL)
                    if br:
                        context.extend(br)
            ctx_note = 'context: %d blocks from %s' % (len(ctx.get('buildings', [])), os.path.basename(path))
        else:
            ctx_note = 'context file not found: %s' % path

    # ------------------------------------------------------------ INFO
    tower_top = ztop
    info = [
        'DAAD 5-1 | Virtual Game Development Center, Studio IX - Grasshopper rebuild',
        'tower floors: base %d + lean %d + shaft %d (+ crown)' % (base_floors, lean_floors, shaft_floors),
        'floor-to-floor %.3f m, slab band %.2f m' % (floor_h, slab_t),
        'lean: %.3f m per floor = %.3f deg from vertical, total %.2f m west' % (
            lean_shift, math.degrees(math.atan(lean_shift / floor_h)), lean_shift * lean_floors),
        'crown gables %.3f deg, gallery nose %.3f, tail %.3f / %.3f, stairs %.2f' % (
            crown_angle, ANG['gallery_nose'], ANG['tail_top'], ANG['tail_soffit'], ANG['stairs']),
        'roof base +%.2f, crown top +%.2f (%.2f m above site)' % (zr, tower_top, tower_top - GROUND_Z),
        'tower plate %.2f x %.2f m, approx tower GFA %.0f m2' % (tower_w, tower_d, gfa),
        'cantilever tip x = %.2f (gallery overhang %.2f m past the lift core)' % (tip, LIFT_CORE[0] - tip),
        'objects: glass %d, mullions %d, slabs %d, podium %d' % (len(glass), len(mullions), len(slabs), len(podium) + len(podium_dark)),
        'tower feature stairs: %d' % n_st,
        fac_note,
        ctx_note,
    ]
    if bake_now:
        groups = [('site', site), ('landscape', landscape), ('podium', podium), ('podium_dark', podium_dark),
                  ('glass', glass), ('mullions', mullions), ('slabs', slabs), ('structure', structure),
                  ('context', context), ('paving', paving), ('accents', accents), ('joints', joints)]
        info.append(bake(groups, 'DAAD 5-1'))

    return site, landscape, podium, podium_dark, glass, mullions, slabs, structure, context, paving, accents, joints, '\n'.join(info)


# -----------------------------------------------------------------------------
# Grasshopper script-mode entry: input params are globals, outputs read back by name
# -----------------------------------------------------------------------------
def _g(name):
    return globals().get(name, None)


site, landscape, podium, podium_dark, glass, mullions, slabs, structure, context, paving, accents, joints, info = build(
    _g('floor_h'), _g('slab_t'), _g('base_floors'), _g('lean_floors'), _g('lean_shift'), _g('shaft_floors'),
    _g('crown_angle'), _g('tower_w'), _g('tower_d'), _g('mull_tower'), _g('mull_podium'), _g('mull_w'),
    _g('mull_d'), _g('transoms'), _g('cantilever'), _g('show_context'), _g('context_path'), _g('bake_now'),
    _g('facade_detail'), _g('panel_w'), _g('panel_h'))
