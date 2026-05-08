"""Cosmology constants and coordinate transforms shared across preprocessing.

Standard: Planck 2018 LambdaCDM (Aghanim+2020), H0 = 67.4 km/s/Mpc, Om = 0.315.
All output positions are Supergalactic Cartesian comoving Mpc, Milky Way at origin.
"""
import numpy as np
from astropy.cosmology import FlatLambdaCDM
from astropy.coordinates import SkyCoord
import astropy.units as u

COSMO = FlatLambdaCDM(H0=67.4, Om0=0.315)


def comoving_mpc(z):
    """Comoving distance in Mpc for redshift z (array or scalar)."""
    z = np.asarray(z)
    return COSMO.comoving_distance(z).to(u.Mpc).value


def cz_to_z(cz_kms):
    """Heliocentric velocity (km/s) -> redshift, low-z approximation.

    For cz < ~30000 the relativistic correction is < 0.5%, acceptable for 2MRS scope.
    """
    return np.asarray(cz_kms) / 299792.458


def icrs_to_supergalactic_cartesian(ra_deg, dec_deg, dist_mpc):
    """ICRS RA/Dec/distance -> Supergalactic Cartesian (SGX, SGY, SGZ) in Mpc."""
    sc = SkyCoord(
        ra=np.asarray(ra_deg) * u.deg,
        dec=np.asarray(dec_deg) * u.deg,
        distance=np.asarray(dist_mpc) * u.Mpc,
        frame='icrs',
    )
    sg = sc.supergalactic
    sg.representation_type = 'cartesian'
    return (
        sg.sgx.to(u.Mpc).value,
        sg.sgy.to(u.Mpc).value,
        sg.sgz.to(u.Mpc).value,
    )


def supergalactic_lonlat_to_cartesian(sgl_deg, sgb_deg, dist_mpc):
    """SGL/SGB/distance -> Supergalactic Cartesian.

    Used for Cosmicflows-4 which already publishes positions in SG coordinates.
    """
    sgl = np.deg2rad(np.asarray(sgl_deg))
    sgb = np.deg2rad(np.asarray(sgb_deg))
    d = np.asarray(dist_mpc)
    x = d * np.cos(sgb) * np.cos(sgl)
    y = d * np.cos(sgb) * np.sin(sgl)
    z = d * np.sin(sgb)
    return x, y, z
